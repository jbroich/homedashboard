package com.homedashboard.model;

import java.time.OffsetDateTime;

public record LatestMeasurementResponse(
        Long id,
        Room room,
        Double temperature,
        Double humidity,
        Integer batteryPercentage,
        OffsetDateTime ts,
        Double absoluteHumidityGPerM3,
        Double dewPointC) {

    public static LatestMeasurementResponse from(Measurement reading) {
        var metrics = ClimateMetrics.from(reading.getTemperature(), reading.getHumidity());
        return new LatestMeasurementResponse(
                reading.getId(), reading.getRoom(), reading.getTemperature(), reading.getHumidity(),
                reading.getBatteryPercentage(), reading.getTs(),
                metrics.absoluteHumidityGPerM3(), metrics.dewPointC());
    }
}
