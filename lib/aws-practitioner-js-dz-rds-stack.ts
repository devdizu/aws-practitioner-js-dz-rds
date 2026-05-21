import * as cdk from "aws-cdk-lib/core";
import { Construct } from "constructs";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as lambdaNodejs from "aws-cdk-lib/aws-lambda-nodejs";
import { aws_apigateway as apigateway } from "aws-cdk-lib";
import * as ec2 from "aws-cdk-lib/aws-ec2";
import * as rds from "aws-cdk-lib/aws-rds";
import * as path from "path";

export class AwsPractitionerJsDzRdsStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const vpc = new ec2.Vpc(this, "AppVpc", {
      maxAzs: 2,
      natGateways: 0,
      subnetConfiguration: [
        {
          name: "isolated",
          subnetType: ec2.SubnetType.PRIVATE_ISOLATED,
        },
      ],
    });

    const lambdaSecurityGroup = new ec2.SecurityGroup(this, "LambdaSecurityGroup", {
      vpc,
      description: "Security group for Nest Lambda function",
      allowAllOutbound: true,
    });

    const secretsEndpointSecurityGroup = new ec2.SecurityGroup(
      this,
      "SecretsEndpointSecurityGroup",
      {
        vpc,
        description: "Security group for Secrets Manager VPC endpoint",
        allowAllOutbound: false,
      },
    );

    secretsEndpointSecurityGroup.addIngressRule(
      lambdaSecurityGroup,
      ec2.Port.tcp(443),
      "Allow Lambda to access Secrets Manager endpoint",
    );

    vpc.addInterfaceEndpoint("SecretsManagerEndpoint", {
      service: ec2.InterfaceVpcEndpointAwsService.SECRETS_MANAGER,
      subnets: {
        subnetType: ec2.SubnetType.PRIVATE_ISOLATED,
      },
      securityGroups: [secretsEndpointSecurityGroup],
    });

    const databaseSecurityGroup = new ec2.SecurityGroup(this, "DatabaseSecurityGroup", {
      vpc,
      description: "Security group for PostgreSQL RDS instance",
      allowAllOutbound: false,
    });

    databaseSecurityGroup.addIngressRule(
      lambdaSecurityGroup,
      ec2.Port.tcp(5432),
      "Allow Lambda to access PostgreSQL",
    );

    const postgresInstance = new rds.DatabaseInstance(this, "PostgresInstance", {
      vpc,
      vpcSubnets: {
        subnetType: ec2.SubnetType.PRIVATE_ISOLATED,
      },
      securityGroups: [databaseSecurityGroup],
      engine: rds.DatabaseInstanceEngine.postgres({
        version: rds.PostgresEngineVersion.VER_16_13,
      }),
      instanceType: ec2.InstanceType.of(
        ec2.InstanceClass.BURSTABLE3,
        ec2.InstanceSize.MICRO,
      ),
      credentials: rds.Credentials.fromGeneratedSecret("postgres"),
      databaseName: "cartdb",
      allocatedStorage: 20,
      maxAllocatedStorage: 100,
      publiclyAccessible: false,
      multiAz: false,
      backupRetention: cdk.Duration.days(1),
    });

    const lambdaFunction = new lambdaNodejs.NodejsFunction(
      this,
      "LambdaFunction",
      {
        runtime: lambda.Runtime.NODEJS_24_X,
        memorySize: 1024,
        timeout: cdk.Duration.seconds(30),
        entry: path.join(__dirname, "../nodejs-aws-cart-api/dist/lambda.js"),
        handler: "handler",
        vpc,
        vpcSubnets: {
          subnetType: ec2.SubnetType.PRIVATE_ISOLATED,
        },
        securityGroups: [lambdaSecurityGroup],
        environment: {
          DB_HOST: postgresInstance.dbInstanceEndpointAddress,
          DB_PORT: postgresInstance.dbInstanceEndpointPort,
          DB_NAME: "cartdb",
          DB_SECRET_ARN: postgresInstance.secret?.secretArn ?? "",
        },
        bundling: {
          externalModules: [
            "@aws-sdk/*",
            "@smithy/*",
            "@nestjs/platform-socket.io",
            "kafkajs",
            "ioredis",
            "mqtt",
            "amqplib",
            "nats",
            "amqp-connection-manager",
            "@grpc/grpc-js",
            "@grpc/proto-loader",
          ],
        },
      },
    );

    if (postgresInstance.secret) {
      postgresInstance.secret.grantRead(lambdaFunction);
    }

    const api = new apigateway.RestApi(this, "NestApi", {
      restApiName: "Nest Service",
      description: "This service serves a Nest.js application.",
    });

    const lambdaIntegration = new apigateway.LambdaIntegration(lambdaFunction);

    // Conectar todas las rutas y métodos HTTP a la Lambda
    const rootResource = api.root;
    rootResource.addMethod("ANY", lambdaIntegration);
    rootResource.addResource("{proxy+}").addMethod("ANY", lambdaIntegration);

    new cdk.CfnOutput(this, "PostgresEndpoint", {
      value: postgresInstance.dbInstanceEndpointAddress,
      description: "RDS PostgreSQL endpoint",
    });

    new cdk.CfnOutput(this, "PostgresSecretArn", {
      value: postgresInstance.secret?.secretArn ?? "",
      description: "Secrets Manager ARN for PostgreSQL credentials",
    });
  }
}
