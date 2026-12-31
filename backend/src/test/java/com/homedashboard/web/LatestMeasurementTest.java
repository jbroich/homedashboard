package com.homedashboard.web;

import com.homedashboard.model.Measurement;
import com.homedashboard.model.Room;
import com.homedashboard.repository.MeasurementRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;

import static org.hamcrest.Matchers.closeTo;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class LatestMeasurementTest {
    @Test
    void includesDerivedMetricsAlongsideOriginalReading(@Autowired MockMvc mvc,
                                                        @Autowired MeasurementRepository repository) throws Exception {
        Measurement reading = new Measurement();
        reading.setRoom(Room.OFFICE);
        reading.setTemperature(20.0);
        reading.setHumidity(50.0);
        reading.setBatteryPercentage(93);
        reading.setTs(OffsetDateTime.now());
        repository.save(reading);

        mvc.perform(get("/api/measurements/office/latest"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(reading.getId().intValue()))
                .andExpect(jsonPath("$.room").value("OFFICE"))
                .andExpect(jsonPath("$.temperature").value(20.0))
                .andExpect(jsonPath("$.humidity").value(50.0))
                .andExpect(jsonPath("$.batteryPercentage").value(93))
                .andExpect(jsonPath("$.ts").isString())
                .andExpect(jsonPath("$.absoluteHumidityGPerM3").value(closeTo(8.64, 0.02)))
                .andExpect(jsonPath("$.dewPointC").value(closeTo(9.26, 0.02)));
    }
}
