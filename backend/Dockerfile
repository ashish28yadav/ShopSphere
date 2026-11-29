FROM maven:3.9-eclipse-temurin-21-alpine AS build

WORKDIR /workspace
COPY pom.xml .
COPY src ./src
RUN mvn -B -DskipTests package

FROM eclipse-temurin:21-jre-alpine

RUN addgroup -S shopsphere && adduser -S shopsphere -G shopsphere \
    && mkdir -p /app/uploads/products \
    && chown -R shopsphere:shopsphere /app
WORKDIR /app
COPY --from=build --chown=shopsphere:shopsphere /workspace/target/*.jar /app/app.jar

USER shopsphere
EXPOSE 8080
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75.0", "-jar", "/app/app.jar"]
