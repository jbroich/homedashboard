-- Seed an empty development database so the dashboard has readings to display.
INSERT INTO measurement (room, temperature_c, humidity_percent, battery_percent, ts)
SELECT 'LIVINGROOM', sample.temperature, sample.humidity, 95, sample.measured_at
FROM (VALUES
    (21.0, 47.0, CURRENT_TIMESTAMP - INTERVAL '1 hour'),
    (21.5, 45.0, CURRENT_TIMESTAMP)
) AS sample(temperature, humidity, measured_at)
WHERE NOT EXISTS (SELECT 1 FROM measurement);
