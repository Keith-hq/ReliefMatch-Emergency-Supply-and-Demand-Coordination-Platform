FROM quay.io/wildfly/wildfly:38.0.1.Final-jdk21
ARG RELIEFMATCH_WAR_SOURCE=target/reliefmatch.war
ARG RELIEFMATCH_DEPLOYMENT_NAME=reliefmatch.war
USER root
RUN mkdir -p /opt/jboss/wildfly/modules/org/postgresql/main
COPY target/driver/postgresql.jar /opt/jboss/wildfly/modules/org/postgresql/main/postgresql.jar
COPY docker/postgresql-module.xml /opt/jboss/wildfly/modules/org/postgresql/main/module.xml
COPY docker/configure-wildfly.cli /opt/jboss/wildfly/standalone/configuration/configure-wildfly.cli
COPY --chown=jboss:jboss ${RELIEFMATCH_WAR_SOURCE} /opt/jboss/wildfly/standalone/deployments/${RELIEFMATCH_DEPLOYMENT_NAME}
RUN /opt/jboss/wildfly/bin/jboss-cli.sh --file=/opt/jboss/wildfly/standalone/configuration/configure-wildfly.cli && chown -R jboss:jboss /opt/jboss/wildfly/standalone
USER jboss
EXPOSE 8080
CMD ["/opt/jboss/wildfly/bin/standalone.sh", "-c", "standalone-full.xml", "-b", "0.0.0.0"]
