package com.homedashboard;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.SpringApplication;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import com.homedashboard.model.Measurement;
import com.homedashboard.model.Room;
import com.homedashboard.repository.MeasurementRepository;

/**
 * Starts the application against PostgreSQL with the runtime configuration. The test
 * application.properties hides the runtime file on the classpath, so it is loaded by path.
 */
@Testcontainers
class FlywayMigrationTest {

    private static final String RUNTIME_CONFIG =
            "--spring.config.location=file:src/main/resources/application.properties";

    @Container
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:15");

    private JdbcTemplate jdbcTemplate;

    @BeforeEach
    void resetDatabase() {
        jdbcTemplate = new JdbcTemplate(new DriverManagerDataSource(
                POSTGRES.getJdbcUrl(), POSTGRES.getUsername(), POSTGRES.getPassword()));
        jdbcTemplate.execute("DROP SCHEMA public CASCADE");
        jdbcTemplate.execute("CREATE SCHEMA public");
    }

    @Test
    void buildsAnEmptyDatabaseFromMigrations() {
        try (var application = startApplication()) {
            assertThat(loadAppliedVersions()).containsExactly("1");
            assertRoomTimestampIndexExists();
            assertThat(loadMeasurements()).isEmpty();
            assertNewMeasurementCanBeStored(application);
        }
    }

    @Test
    void adoptsADatabaseCreatedByHibernateWithoutChangingItsRows() {
        createLegacySchema();
        jdbcTemplate.execute("""
                INSERT INTO measurement (room, temperature_c, humidity_percent, battery_percent, ts) VALUES
                    ('LIVINGROOM', 21.37, 45.5, 95, '2026-09-14T10:00:00.123456Z'),
                    ('BEDROOM', 19.0, 50.25, 80, '2026-09-14T11:00:00Z'),
                    ('OFFICE', NULL, NULL, 12, '2026-09-14T12:00:00Z'),
                    ('KITCHEN', -3.5, 60.0, NULL, '2026-09-14T13:00:00Z')""");
        jdbcTemplate.execute("DELETE FROM measurement WHERE id = 2");
        List<Map<String, Object>> measurementsBeforeMigration = loadMeasurements();
        assertThat(measurementsBeforeMigration).hasSize(3);

        try (var application = startApplication()) {
            assertThat(loadMeasurements()).isEqualTo(measurementsBeforeMigration);
            assertThat(loadAppliedVersions()).containsExactly("0", "1");
            assertRoomTimestampIndexExists();
            assertNewMeasurementCanBeStored(application);
        }
    }

    @Test
    void refusesToStartWhenAColumnIsMissing() {
        createLegacySchema();
        jdbcTemplate.execute("ALTER TABLE measurement DROP COLUMN battery_percent");

        assertThatThrownBy(this::startApplication)
                .hasStackTraceContaining(
                        "Schema-validation: missing column [battery_percent] in table [measurement]");
    }

    @Test
    void refusesToStartWhenAColumnHasTheWrongType() {
        createLegacySchema();
        jdbcTemplate.execute("ALTER TABLE measurement ALTER COLUMN temperature_c TYPE varchar(255)");

        assertThatThrownBy(this::startApplication)
                .hasStackTraceContaining(
                        "Schema-validation: wrong column type encountered in column [temperature_c]");
    }

    @Test
    void runsLocalSeedOnlyOnceAfterMigrations() {
        String[] localComposeArguments = {
                "--spring.sql.init.mode=always",
                "--spring.sql.init.data-locations=file:../dev/seed.sql"
        };

        startApplication(localComposeArguments).close();
        List<Map<String, Object>> seededMeasurements = loadMeasurements();
        assertThat(seededMeasurements).hasSize(2);

        startApplication(localComposeArguments).close();
        assertThat(loadMeasurements()).isEqualTo(seededMeasurements);
    }

    private ConfigurableApplicationContext startApplication(String... extraArguments) {
        var arguments = new ArrayList<>(List.of(
                RUNTIME_CONFIG,
                "--server.port=0",
                "--mqtt.enabled=false",
                "--spring.datasource.url=" + POSTGRES.getJdbcUrl(),
                "--spring.datasource.username=" + POSTGRES.getUsername(),
                "--spring.datasource.password=" + POSTGRES.getPassword()));
        arguments.addAll(List.of(extraArguments));
        return SpringApplication.run(HomedashboardApplication.class, arguments.toArray(String[]::new));
    }

    private void createLegacySchema() {
        new ResourceDatabasePopulator(new ClassPathResource("db/legacy-hibernate-schema.sql"))
                .execute(jdbcTemplate.getDataSource());
    }

    private List<Map<String, Object>> loadMeasurements() {
        return jdbcTemplate.queryForList("SELECT * FROM measurement ORDER BY id");
    }

    private List<String> loadAppliedVersions() {
        return jdbcTemplate.queryForList(
                "SELECT version FROM flyway_schema_history WHERE success ORDER BY installed_rank",
                String.class);
    }

    private void assertRoomTimestampIndexExists() {
        assertThat(jdbcTemplate.queryForList(
                "SELECT indexdef FROM pg_indexes WHERE indexname = 'idx_measurement_room_ts'", String.class))
                .singleElement().asString().endsWith("ON public.measurement USING btree (room, ts)");
    }

    private void assertNewMeasurementCanBeStored(ConfigurableApplicationContext application) {
        int measurementCountBeforeInsert = loadMeasurements().size();
        MeasurementRepository measurementRepository = application.getBean(MeasurementRepository.class);
        Measurement measurement = new Measurement();
        measurement.setRoom(Room.TOILET);
        measurement.setTemperature(20.5);
        measurement.setHumidity(55.0);
        measurement.setBatteryPercentage(70);
        measurement.setTs(OffsetDateTime.parse("2026-09-15T10:00:00Z"));

        Long id = measurementRepository.save(measurement).getId();

        Measurement storedMeasurement = measurementRepository.findTopByRoomOrderByTsDesc(Room.TOILET).orElseThrow();
        assertThat(storedMeasurement.getId()).isEqualTo(id);
        assertThat(storedMeasurement.getTemperature()).isEqualTo(20.5);
        assertThat(loadMeasurements()).hasSize(measurementCountBeforeInsert + 1);
    }
}
