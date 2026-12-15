FROM maven:3.9.9-eclipse-temurin-21 AS build
WORKDIR /build
COPY pom.xml .
COPY src/ src/
RUN --mount=type=cache,target=/root/.m2/repository \
    --mount=type=secret,id=maven_settings,target=/root/.m2/settings.xml \
    mvn -B -ntp verify

FROM quay.io/wildfly/wildfly:38.0.1.Final-jdk21
COPY --from=build /build/target/driver/*.jar /tmp/postgresql.jar
COPY deploy/wildfly.cli /tmp/wildfly.cli
RUN $JBOSS_HOME/bin/jboss-cli.sh --file=/tmp/wildfly.cli && \
    mkdir -p "$JBOSS_HOME/standalone/data/activemq" && \
    rm -rf "$JBOSS_HOME/standalone/configuration/standalone_xml_history"
COPY --from=build --chown=jboss:root /build/target/ROOT.war $JBOSS_HOME/standalone/deployments/
CMD ["/opt/jboss/wildfly/bin/standalone.sh", "-c", "standalone-full.xml", "-b", "0.0.0.0"]
