#!/usr/bin/env bash
# Run inside a disposable WildFly instance with an idle AllocationEvents queue.
set -euo pipefail
work=$(mktemp -d)
name="relief-probe-${work##*.}.jar"
admin=("$JBOSS_HOME/bin/jboss-cli.sh" --connect --controller="${WILDFLY_CONTROLLER:-127.0.0.1:9990}")
trap 'rm -rf "$work"' EXIT
cd "$work"
cat > QueueProbe.java <<'JAVA'
import jakarta.annotation.PostConstruct;
import jakarta.annotation.Resource;
import jakarta.ejb.Singleton;
import jakarta.ejb.Startup;
import jakarta.ejb.TransactionAttribute;
import jakarta.ejb.TransactionAttributeType;
import jakarta.jms.ConnectionFactory;
import jakarta.jms.JMSContext;
import jakarta.jms.Queue;
import java.util.UUID;

@Singleton @Startup
@TransactionAttribute(TransactionAttributeType.NOT_SUPPORTED)
public class QueueProbe {
    @Resource(lookup="java:/ConnectionFactory") ConnectionFactory factory;
    @Resource(lookup="java:/jms/queue/AllocationEvents") Queue queue;

    @PostConstruct
    public void verify() {
        String id = UUID.randomUUID().toString();
        try (JMSContext context = factory.createContext();
             var consumer = context.createConsumer(queue, "JMSCorrelationID = '" + id + "'")) {
            context.createProducer().setJMSCorrelationID(id).send(queue, id);
            if (!id.equals(consumer.receiveBody(String.class, 5000))) {
                throw new IllegalStateException("JMS round trip failed");
            }
        }
    }
}
JAVA
api="$JBOSS_HOME/modules/system/layers/base/jakarta"
cp=$(printf '%s:' "$api"/{annotation,ejb,jms}/api/main/*.jar)
javac -classpath "$cp" QueueProbe.java
jar --create --file "$name" QueueProbe.class
"${admin[@]}" --command="deploy $work/$name"
"${admin[@]}" --command="undeploy $name"
echo 'PASS AllocationEvents JMS send, receive and probe removal'
