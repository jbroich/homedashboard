package com.homedashboard.mqtt;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.timeout;
import static org.mockito.Mockito.verify;

import java.nio.charset.StandardCharsets;

import org.eclipse.paho.client.mqttv3.MqttClient;
import org.eclipse.paho.client.mqttv3.MqttException;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.test.util.ReflectionTestUtils;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.homedashboard.model.Measurement;
import com.homedashboard.model.Room;
import com.homedashboard.service.MeasurementService;

@Testcontainers
class MqttSubscriberTest {

    private static final String SUBSCRIBER_CLIENT_ID = "homedashboard-backend-test";

    @Container
    static final GenericContainer<?> BROKER = new GenericContainer<>("eclipse-mosquitto:2")
            .withCommand("mosquitto", "-c", "/mosquitto-no-auth.conf")
            .withExposedPorts(1883);

    private MeasurementService measurementService;
    private MqttSubscriber mqttSubscriber;

    @BeforeEach
    void startSubscriber() throws MqttException {
        measurementService = mock(MeasurementService.class);
        mqttSubscriber = new MqttSubscriber(measurementService, new ObjectMapper());
        ReflectionTestUtils.setField(mqttSubscriber, "brokerUrl", getBrokerUrl());
        ReflectionTestUtils.setField(mqttSubscriber, "topic", "zigbee2mqtt/+");
        ReflectionTestUtils.setField(mqttSubscriber, "clientId", SUBSCRIBER_CLIENT_ID);
        mqttSubscriber.start();
    }

    @AfterEach
    void stopSubscriber() throws MqttException {
        mqttSubscriber.stop();
    }

    @Test
    void storesMeasurementsAfterTheConnectionWasLost() throws MqttException {
        interruptSubscriberConnection();

        // The broker delivers a retained message as soon as the subscriber subscribes again.
        publishRetained("zigbee2mqtt/office", "{\"temperature\":20.5,\"humidity\":55.0,\"battery\":70}");

        ArgumentCaptor<Measurement> storedMeasurement = ArgumentCaptor.forClass(Measurement.class);
        verify(measurementService, timeout(10_000)).create(storedMeasurement.capture());
        assertThat(storedMeasurement.getValue().getRoom()).isEqualTo(Room.OFFICE);
        assertThat(storedMeasurement.getValue().getTemperature()).isEqualTo(20.5);
        assertThat(storedMeasurement.getValue().getHumidity()).isEqualTo(55.0);
        assertThat(storedMeasurement.getValue().getBatteryPercentage()).isEqualTo(70);
    }

    /** A broker drops the existing connection when another client connects with the same ID. */
    private void interruptSubscriberConnection() throws MqttException {
        try (MqttClient interruptingClient = new MqttClient(getBrokerUrl(), SUBSCRIBER_CLIENT_ID, null)) {
            interruptingClient.connect();
            interruptingClient.disconnect();
        }
    }

    private void publishRetained(String topic, String payload) throws MqttException {
        try (MqttClient publisher = new MqttClient(getBrokerUrl(), "test-publisher", null)) {
            publisher.connect();
            publisher.publish(topic, payload.getBytes(StandardCharsets.UTF_8), 1, true);
            publisher.disconnect();
        }
    }

    private String getBrokerUrl() {
        return "tcp://" + BROKER.getHost() + ":" + BROKER.getMappedPort(1883);
    }
}
