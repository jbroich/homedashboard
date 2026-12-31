package com.homedashboard.model;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.junit.jupiter.api.Assertions.assertEquals;

class ClimateMetricsTest {
    @Test
    void derivesIndoorClimateFromTemperatureAndRelativeHumidity() {
        var metrics = ClimateMetrics.from(20.0, 50.0);

        assertEquals(8.64, metrics.absoluteHumidityGPerM3(), 0.02);
        assertEquals(9.26, metrics.dewPointC(), 0.02);
    }

    @Test
    void dryAirHasNoFiniteDewPoint() {
        assertEquals(new ClimateMetrics(0.0, null), ClimateMetrics.from(20.0, 0.0));
    }

    @ParameterizedTest
    // Independent saturation values from the Buck equation over water (1% tolerance).
    @CsvSource({"-45, 0.106", "-5, 3.41", "60, 129.73"})
    void saturatedAirHasDewPointAtAirTemperature(double temperature, double waterContent) {
        var metrics = ClimateMetrics.from(temperature, 100.0);
        assertEquals(temperature, metrics.dewPointC(), 0.001);
        assertEquals(waterContent, metrics.absoluteHumidityGPerM3(), 0.01 * waterContent);
    }

    @ParameterizedTest
    @CsvSource({",50", "20,", "-46,60", "61,60", "20,-1", "20,101", "NaN,50", "20,Infinity"})
    void unavailableOrInvalidInputsGiveNoDerivedValues(Double temperature, Double humidity) {
        assertEquals(new ClimateMetrics(null, null), ClimateMetrics.from(temperature, humidity));
    }
}
