# Stage 1: Build
FROM openjdk:17-slim AS build
WORKDIR /app
COPY . .
RUN chmod +x gradlew
RUN ./gradlew clean shadowJar --no-daemon
RUN ls -l build/libs

# Stage 2: Run
FROM openjdk:17-slim
WORKDIR /app
COPY --from=build /app/build/libs/pdf-graph-backend-1.0-SNAPSHOT-all.jar ./app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
