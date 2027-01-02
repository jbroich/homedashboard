package com.homedashboard.model;

public record ClimateMetrics(Double absoluteHumidityGPerM3, Double dewPointC) {
    // Magnus approximation for saturation over liquid water.
    private static final double A = 17.62;
    private static final double B_C = 243.12;

    public static ClimateMetrics from(Double temperatureC, Double humidityPercent) {
        if (temperatureC == null || !Double.isFinite(temperatureC) || temperatureC < -45 || temperatureC > 60
                || humidityPercent == null || !Double.isFinite(humidityPercent)
                || humidityPercent < 0 || humidityPercent > 100) {
            return new ClimateMetrics(null, null);
        }
        if (humidityPercent == 0) {
            return new ClimateMetrics(0.0, null);
        }

        double fraction = humidityPercent / 100.0;
        double exponent = A * temperatureC / (B_C + temperatureC);
        double vaporPressureHpa = 6.112 * Math.exp(exponent) * fraction;
        double absoluteHumidity = 216.7 * vaporPressureHpa / (273.15 + temperatureC);
        double gamma = Math.log(fraction) + exponent;
        return new ClimateMetrics(absoluteHumidity, B_C * gamma / (A - gamma));
    }
}
