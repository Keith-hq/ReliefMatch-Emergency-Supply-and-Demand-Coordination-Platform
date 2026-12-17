package org.reliefmatch.messaging;

import jakarta.jms.DeliveryMode;
import jakarta.jms.TextMessage;
import org.apache.activemq.artemis.jms.client.ActiveMQConnectionFactory;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;

import static org.junit.jupiter.api.Assertions.*;

@Tag("integration")
@Testcontainers(disabledWithoutDocker = true)
class ArtemisJmsIT {
    private static final String USER="reliefmatch";
    private static final String PASSWORD="test-only-password";
    @Container static final GenericContainer<?> ARTEMIS=new GenericContainer<>(DockerImageName.parse("apache/activemq-artemis:2.39.0-alpine"))
            .withEnv("ARTEMIS_USER",USER).withEnv("ARTEMIS_PASSWORD",PASSWORD).withExposedPorts(61616);

    @Test void persistentJmsMessageCanBeConsumed() throws Exception {
        String url="tcp://"+ARTEMIS.getHost()+":"+ARTEMIS.getMappedPort(61616);
        try(var factory=new ActiveMQConnectionFactory(url);var producer=factory.createContext(USER,PASSWORD);var consumer=factory.createContext(USER,PASSWORD)){
            var queue=producer.createQueue("reliefmatch-it");
            producer.createProducer().setDeliveryMode(DeliveryMode.PERSISTENT).send(queue,"event-id-123|WATER|5|PENDING_DELIVERY");
            var received=consumer.createConsumer(queue).receive(5000);
            assertInstanceOf(TextMessage.class,received);
            assertEquals("event-id-123|WATER|5|PENDING_DELIVERY",((TextMessage)received).getText());
        }
    }
}
