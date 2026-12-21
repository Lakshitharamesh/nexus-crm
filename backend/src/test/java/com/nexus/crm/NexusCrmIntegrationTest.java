package com.nexus.crm;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class NexusCrmIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String loginAs(String email, String password) throws Exception {
        String body = """
                {"email": "%s", "password": "%s"}
                """.formatted(email, password);
        MvcResult res = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("accessToken").asText();
    }

    @Test
    void authRegisterForgotAndResetPasswordFlowWorks() throws Exception {
        String regBody = """
                {
                  "fullName": "Test Rep",
                  "email": "test.rep.flow@nexuscrm.io",
                  "password": "Password@123",
                  "roleName": "SALES_REP",
                  "jobTitle": "Account Executive"
                }
                """;
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(regBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.role").value("SALES_REP"));

        MvcResult forgot = mockMvc.perform(post("/api/v1/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\": \"test.rep.flow@nexuscrm.io\"}"))
                .andExpect(status().isOk())
                .andReturn();
        String resetToken = objectMapper.readTree(forgot.getResponse().getContentAsString()).get("resetToken").asText();

        mockMvc.perform(post("/api/v1/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"token": "%s", "newPassword": "NewPassword@456"}
                                """.formatted(resetToken)))
                .andExpect(status().isOk());

        String newToken = loginAs("test.rep.flow@nexuscrm.io", "NewPassword@456");
        mockMvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + newToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("test.rep.flow@nexuscrm.io"));
    }

    @Test
    void superAdminCanAccessDashboardSearchNotificationsAndReports() throws Exception {
        String token = loginAs("alex.mercer@nexuscrm.io", "Password@123");

        mockMvc.perform(get("/api/v1/dashboard").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.kpis.totalCustomers").isNumber())
                .andExpect(jsonPath("$.kpis.totalRevenue").isNumber());

        mockMvc.perform(get("/api/v1/search?q=Aether").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());

        mockMvc.perform(get("/api/v1/notifications").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items").isArray());

        mockMvc.perform(get("/api/v1/reports").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.winLossAnalysis.wonCount").isNumber());

        mockMvc.perform(get("/api/v1/reports/export").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", "attachment; filename=nexus-analytics-report.csv"));
    }

    @Test
    void supportExecutiveIsBlockedFromRestrictedModules() throws Exception {
        String token = loginAs("sophia.patel@nexuscrm.io", "Password@123");

        mockMvc.perform(get("/api/v1/settings").header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/reports").header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/leads").header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());
    }

    @Test
    void leadConversionCsvImportAndExportWork() throws Exception {
        String token = loginAs("elena.rostova@nexuscrm.io", "Password@123");

        String csv = "Name,Company,Email,Phone,Source,Status,Priority,Score,ExpectedValue,Notes\n" +
                "CSV Lead,CsvCorp,csv.lead@csvcorp.io,555-1234,WEBSITE,New,HIGH,80,35000,Imported\n";
        MockMultipartFile file = new MockMultipartFile("file", "leads.csv", "text/csv", csv.getBytes(StandardCharsets.UTF_8));
        mockMvc.perform(multipart("/api/v1/leads/import").file(file)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.importedCount").value(1));

        mockMvc.perform(get("/api/v1/leads/export").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        String createLeadBody = """
                {
                  "name": "Integration Prospect",
                  "companyName": "TestCorp AI",
                  "email": "prospect@testcorp.ai",
                  "source": "WEBSITE",
                  "status": "Qualified",
                  "priority": "HIGH",
                  "score": 85,
                  "expectedValue": 42000
                }
                """;
        MvcResult created = mockMvc.perform(post("/api/v1/leads")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createLeadBody))
                .andExpect(status().isCreated())
                .andReturn();

        long leadId = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();

        MvcResult converted = mockMvc.perform(post("/api/v1/leads/" + leadId + "/convert")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode convJson = objectMapper.readTree(converted.getResponse().getContentAsString());
        long customerId = convJson.get("customerId").asLong();
        assertThat(customerId).isPositive();
        assertThat(convJson.get("lead").get("status").asText()).isEqualTo("Converted");

        mockMvc.perform(get("/api/v1/customers/" + customerId + "/profile")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.customer.email").value("prospect@testcorp.ai"));
    }

    @Test
    void dealClosedWonUpdatesDashboardRevenueAndTasksLogActivities() throws Exception {
        String token = loginAs("marcus.vance@nexuscrm.io", "Password@123");

        MvcResult dashBefore = mockMvc.perform(get("/api/v1/dashboard").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andReturn();
        double revBefore = objectMapper.readTree(dashBefore.getResponse().getContentAsString())
                .get("kpis").get("totalRevenue").asDouble();

        MvcResult boardRes = mockMvc.perform(get("/api/v1/deals/board").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode board = objectMapper.readTree(boardRes.getResponse().getContentAsString());
        long openStageId = board.get("stages").get(0).get("id").asLong();
        long closedWonStageId = -1;
        for (JsonNode st : board.get("stages")) {
            if (st.get("closedWon").asBoolean()) {
                closedWonStageId = st.get("id").asLong();
                break;
            }
        }
        assertThat(closedWonStageId).isPositive();

        MvcResult dealCreated = mockMvc.perform(post("/api/v1/deals")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title": "Revenue Sync Deal", "amount": 50000, "stageId": %d}
                                """.formatted(openStageId)))
                .andExpect(status().isCreated())
                .andReturn();
        long dealId = objectMapper.readTree(dealCreated.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(patch("/api/v1/deals/" + dealId + "/stage")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"stageId\": " + closedWonStageId + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.closedWon").value(true));

        MvcResult dashAfter = mockMvc.perform(get("/api/v1/dashboard").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andReturn();
        double revAfter = objectMapper.readTree(dashAfter.getResponse().getContentAsString())
                .get("kpis").get("totalRevenue").asDouble();
        assertThat(revAfter).isEqualTo(revBefore + 50000.0);

        // Task toggle + Communication log
        MvcResult taskCreated = mockMvc.perform(post("/api/v1/tasks")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title": "Verify Contract", "dueDate": "2026-12-30T10:00:00", "priority": "HIGH"}
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        long taskId = objectMapper.readTree(taskCreated.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(patch("/api/v1/tasks/" + taskId + "/toggle")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"));

        mockMvc.perform(post("/api/v1/communication")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"type": "CALL", "subject": "Deal Kickoff Call", "durationMinutes": 20, "outcome": "Aligned"}
                                """))
                .andExpect(status().isCreated());
    }

    @Test
    void settingsPreventsDeletingInUseStageAndDuplicateDepartments() throws Exception {
        String token = loginAs("alex.mercer@nexuscrm.io", "Password@123");

        // Duplicate department returns 400
        mockMvc.perform(post("/api/v1/employees/departments")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\": \"Enterprise Sales\", \"description\": \"Duplicate\"}"))
                .andExpect(status().isBadRequest());

        // Deleting Closed Won stage returns 400
        MvcResult settingsRes = mockMvc.perform(get("/api/v1/settings").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode stages = objectMapper.readTree(settingsRes.getResponse().getContentAsString()).get("pipelineStages");
        long closedWonId = -1;
        for (JsonNode st : stages) {
            if (st.get("closedWon").asBoolean()) {
                closedWonId = st.get("id").asLong();
                break;
            }
        }
        mockMvc.perform(delete("/api/v1/settings/pipeline-stages/" + closedWonId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isBadRequest());
    }
}
