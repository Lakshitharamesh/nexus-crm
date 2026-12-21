package com.nexus.crm.config;

import com.nexus.crm.entity.*;
import com.nexus.crm.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Component
public class DataSeeder implements CommandLineRunner {

    @Value("${app.seed.enabled:true}")
    private boolean seedEnabled;

    private final RoleRepository roleRepository;
    private final DepartmentRepository departmentRepository;
    private final UserRepository userRepository;
    private final EmployeeRepository employeeRepository;
    private final LeadStatusRepository leadStatusRepository;
    private final PipelineStageRepository pipelineStageRepository;
    private final CompanyRepository companyRepository;
    private final CustomerRepository customerRepository;
    private final LeadRepository leadRepository;
    private final DealRepository dealRepository;
    private final TaskRepository taskRepository;
    private final ActivityRepository activityRepository;
    private final NoteRepository noteRepository;
    private final NotificationRepository notificationRepository;
    private final SystemSettingRepository settingRepository;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(
            RoleRepository roleRepository,
            DepartmentRepository departmentRepository,
            UserRepository userRepository,
            EmployeeRepository employeeRepository,
            LeadStatusRepository leadStatusRepository,
            PipelineStageRepository pipelineStageRepository,
            CompanyRepository companyRepository,
            CustomerRepository customerRepository,
            LeadRepository leadRepository,
            DealRepository dealRepository,
            TaskRepository taskRepository,
            ActivityRepository activityRepository,
            NoteRepository noteRepository,
            NotificationRepository notificationRepository,
            SystemSettingRepository settingRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.roleRepository = roleRepository;
        this.departmentRepository = departmentRepository;
        this.userRepository = userRepository;
        this.employeeRepository = employeeRepository;
        this.leadStatusRepository = leadStatusRepository;
        this.pipelineStageRepository = pipelineStageRepository;
        this.companyRepository = companyRepository;
        this.customerRepository = customerRepository;
        this.leadRepository = leadRepository;
        this.dealRepository = dealRepository;
        this.taskRepository = taskRepository;
        this.activityRepository = activityRepository;
        this.noteRepository = noteRepository;
        this.notificationRepository = notificationRepository;
        this.settingRepository = settingRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (!seedEnabled || roleRepository.count() > 0) {
            return;
        }

        // 1. Roles
        Role superAdmin = saveRole("SUPER_ADMIN", "Super Admin", "Full platform control, security, billing, and system settings",
                "[\"ALL\",\"USERS_MANAGE\",\"ROLES_MANAGE\",\"SETTINGS_MANAGE\",\"REPORTS_EXPORT\",\"DEALS_MANAGE\",\"LEADS_MANAGE\",\"CUSTOMERS_MANAGE\",\"TASKS_MANAGE\",\"COMMUNICATION_MANAGE\"]");
        Role crmAdmin = saveRole("CRM_ADMIN", "CRM Administrator", "Manage CRM configuration, users, pipelines, and data imports",
                "[\"USERS_MANAGE\",\"SETTINGS_MANAGE\",\"REPORTS_EXPORT\",\"DEALS_MANAGE\",\"LEADS_MANAGE\",\"CUSTOMERS_MANAGE\",\"TASKS_MANAGE\",\"COMMUNICATION_MANAGE\",\"EMPLOYEES_VIEW\"]");
        Role salesManager = saveRole("SALES_MANAGER", "Sales Manager", "Oversee team pipeline, approve deals, and view team analytics",
                "[\"REPORTS_EXPORT\",\"DEALS_MANAGE\",\"LEADS_MANAGE\",\"CUSTOMERS_MANAGE\",\"TASKS_MANAGE\",\"COMMUNICATION_MANAGE\",\"EMPLOYEES_VIEW\"]");
        Role salesRep = saveRole("SALES_REP", "Sales Representative", "Manage assigned leads, deals, customers, and daily tasks",
                "[\"DEALS_MANAGE\",\"LEADS_MANAGE\",\"CUSTOMERS_MANAGE\",\"TASKS_MANAGE\",\"COMMUNICATION_MANAGE\"]");
        Role supportExec = saveRole("SUPPORT_EXECUTIVE", "Support Executive", "Manage customer communications, follow-ups, and support tasks",
                "[\"CUSTOMERS_VIEW\",\"TASKS_MANAGE\",\"COMMUNICATION_MANAGE\"]");

        // 2. Departments
        Department execDept = saveDepartment("Executive", "Executive leadership and strategy");
        Department entSales = saveDepartment("Enterprise Sales", "Strategic and enterprise account acquisition");
        Department insideSales = saveDepartment("Inside Sales", "Mid-market and inbound sales velocity");
        Department supportDept = saveDepartment("Customer Support", "Customer success, onboarding, and support");

        // 3. Users & Employees
        Employee empSuper = createUserAndEmployee("alex.mercer@nexuscrm.io", "Alex Mercer", superAdmin, execDept,
                "Chief Revenue Officer", "+1 (415) 890-1100", new BigDecimal("250000.00"));
        Employee empAdmin = createUserAndEmployee("priya.nair@nexuscrm.io", "Priya Nair", crmAdmin, execDept,
                "CRM Operations Director", "+1 (415) 890-1101", new BigDecimal("100000.00"));
        Employee empManager = createUserAndEmployee("marcus.vance@nexuscrm.io", "Marcus Vance", salesManager, entSales,
                "VP of Enterprise Sales", "+1 (415) 890-1102", new BigDecimal("180000.00"));
        Employee empRep1 = createUserAndEmployee("elena.rostova@nexuscrm.io", "Elena Rostova", salesRep, entSales,
                "Senior Account Executive", "+1 (415) 890-1103", new BigDecimal("95000.00"));
        Employee empRep2 = createUserAndEmployee("david.chen@nexuscrm.io", "David Chen", salesRep, insideSales,
                "Account Executive", "+1 (415) 890-1104", new BigDecimal("75000.00"));
        Employee empSupport = createUserAndEmployee("sophia.patel@nexuscrm.io", "Sophia Patel", supportExec, supportDept,
                "Senior Support Executive", "+1 (415) 890-1105", new BigDecimal("30000.00"));

        entSales.setManager(empManager);
        departmentRepository.save(entSales);

        // 4. Lead Statuses
        saveLeadStatus("New", 1, "#3B82F6", true, false);
        saveLeadStatus("Contacted", 2, "#6366F1", false, false);
        saveLeadStatus("Qualified", 3, "#0EA5E9", false, false);
        saveLeadStatus("Proposal", 4, "#8B5CF6", false, false);
        saveLeadStatus("Negotiation", 5, "#F59E0B", false, false);
        saveLeadStatus("Converted", 6, "#10B981", false, true);
        saveLeadStatus("Lost", 7, "#64748B", false, false);

        // 5. Pipeline Stages
        PipelineStage stProspecting = saveStage("Prospecting", 1, 15, "#64748B", false, false);
        PipelineStage stQualification = saveStage("Qualification", 2, 30, "#3B82F6", false, false);
        PipelineStage stNeedsAnalysis = saveStage("Needs Analysis", 3, 50, "#6366F1", false, false);
        PipelineStage stProposal = saveStage("Proposal", 4, 70, "#8B5CF6", false, false);
        PipelineStage stNegotiation = saveStage("Negotiation", 5, 85, "#0D9488", false, false);
        PipelineStage stClosedWon = saveStage("Closed Won", 6, 100, "#059669", true, false);
        PipelineStage stClosedLost = saveStage("Closed Lost", 7, 0, "#DC2626", false, true);

        // 6. Companies
        Company c1 = saveCompany("Aether Dynamics", "Cloud Infrastructure", "https://aetherdynamics.io", "+1 (650) 321-4400", "San Francisco", "USA", new BigDecimal("48000000"), 340);
        Company c2 = saveCompany("Vanguard Logistics", "Supply Chain & Freight", "https://vanguardlogistics.com", "+1 (312) 554-8820", "Chicago", "USA", new BigDecimal("120000000"), 890);
        Company c3 = saveCompany("Solstice FinTech", "Financial Services", "https://solsticefintech.co", "+44 20 7946 0921", "London", "UK", new BigDecimal("65000000"), 410);
        Company c4 = saveCompany("Helios BioLabs", "Biotechnology", "https://heliosbiolabs.com", "+1 (617) 442-9910", "Boston", "USA", new BigDecimal("32000000"), 210);
        Company c5 = saveCompany("Kinetix Retail", "E-Commerce & Retail", "https://kinetixretail.com", "+1 (212) 774-3311", "New York", "USA", new BigDecimal("92000000"), 620);

        // 7. Customers
        Customer cust1 = saveCustomer("Claire", "Whitmore", "c.whitmore@aetherdynamics.io", "+1 (650) 321-4401", c1, "VP of Engineering", "ENTERPRISE", "ACTIVE", new BigDecimal("145000"), empRep1, "REFERRAL", "Key strategic account expanding globally.");
        Customer cust2 = saveCustomer("Henrik", "Lindqvist", "h.lindqvist@vanguardlogistics.com", "+1 (312) 554-8825", c2, "Chief Operating Officer", "ENTERPRISE", "ACTIVE", new BigDecimal("210000"), empManager, "CONFERENCE", "Multi-year SLA contract active.");
        Customer cust3 = saveCustomer("Amara", "Okafor", "amara@solsticefintech.co", "+44 20 7946 0925", c3, "Head of Platform", "MID_MARKET", "ACTIVE", new BigDecimal("78000"), empRep2, "WEBSITE", "Interested in analytics add-on.");
        Customer cust4 = saveCustomer("Julian", "Keller", "jkeller@heliosbiolabs.com", "+1 (617) 442-9915", c4, "Director of IT", "MID_MARKET", "ACTIVE", new BigDecimal("64000"), empRep1, "LINKEDIN", "Scheduled Q1 security review.");
        Customer cust5 = saveCustomer("Maya", "Lin", "maya.lin@kinetixretail.com", "+1 (212) 774-3318", c5, "VP of Digital", "ENTERPRISE", "ACTIVE", new BigDecimal("112000"), empRep2, "PARTNER", "Onboarding phase 2 complete.");

        // 8. Leads
        Lead l1 = saveLead("Liam Thornton", "Vertex Robotics", "liam@vertexrobotics.ai", "+1 (408) 665-1290", "WEBSITE", "Qualified", "HIGH", 82, new BigDecimal("85000"), empRep1, "Requested enterprise security whitepaper and sandbox demo.");
        Lead l2 = saveLead("Nadia Al-Mansoor", "Crescent Energy", "nadia@crescentenergy.com", "+971 4 319 7700", "CONFERENCE", "Proposal", "HIGH", 88, new BigDecimal("140000"), empManager, "Met at SaaS Summit; proposal sent for 250 seats.");
        Lead l3 = saveLead("Tomasz Kowalski", "Nordic Maritime", "t.kowalski@nordicmaritime.eu", "+48 22 490 1122", "LINKEDIN", "Contacted", "MEDIUM", 64, new BigDecimal("45000"), empRep2, "Initial discovery call completed.");
        Lead l4 = saveLead("Rachel Greenwald", "Peak Health Systems", "rachel@peakhealth.org", "+1 (303) 441-7820", "REFERRAL", "New", "HIGH", 75, new BigDecimal("95000"), empRep1, "Referred by Helios BioLabs.");
        Lead l5 = saveLead("Kenji Takahashi", "Sora Cloud", "kenji@soracloud.jp", "+81 3 5550 1920", "PARTNER", "Negotiation", "HIGH", 91, new BigDecimal("125000"), empManager, "Finalizing procurement terms.");
        Lead l6 = saveLead("Olivia Bennett", "Harbor Media", "olivia@harbormedia.co", "+1 (206) 881-3400", "COLD_OUTREACH", "New", "LOW", 42, new BigDecimal("22000"), empRep2, "Inbound newsletter subscriber.");
        Lead l7 = saveLead("Claire Whitmore", "Aether Dynamics", "c.whitmore@aetherdynamics.io", "+1 (650) 321-4401", "REFERRAL", "Converted", "HIGH", 96, new BigDecimal("145000"), empRep1, "Converted to Enterprise Customer.");
        l7.setConvertedCustomer(cust1);
        l7.setConvertedAt(Instant.now().minus(18, ChronoUnit.DAYS));
        leadRepository.save(l7);

        // 9. Deals (including historical Closed Won for rich revenue charts)
        saveDeal("Aether Global Platform License", new BigDecimal("145000"), stClosedWon, 100, LocalDate.now().minusMonths(1), cust1, c1, empRep1, Instant.now().minus(25, ChronoUnit.DAYS));
        saveDeal("Vanguard Fleet CRM Rollout", new BigDecimal("210000"), stClosedWon, 100, LocalDate.now().minusMonths(2), cust2, c2, empManager, Instant.now().minus(55, ChronoUnit.DAYS));
        saveDeal("Solstice Analytics Suite", new BigDecimal("78000"), stClosedWon, 100, LocalDate.now().minusMonths(3), cust3, c3, empRep2, Instant.now().minus(85, ChronoUnit.DAYS));
        saveDeal("Kinetix Omnichannel Expansion", new BigDecimal("112000"), stClosedWon, 100, LocalDate.now().minusDays(8), cust5, c5, empRep2, Instant.now().minus(8, ChronoUnit.DAYS));

        Deal d5 = saveDeal("Aether EU Subsidiary Add-on", new BigDecimal("68000"), stNegotiation, 85, LocalDate.now().plusDays(14), cust1, c1, empRep1, null);
        Deal d6 = saveDeal("Helios Compliance Module", new BigDecimal("54000"), stProposal, 70, LocalDate.now().plusDays(21), cust4, c4, empRep1, null);
        saveDeal("Vanguard Asia-Pacific Pilot", new BigDecimal("92000"), stNeedsAnalysis, 50, LocalDate.now().plusDays(35), cust2, c2, empManager, null);
        saveDeal("Solstice AI Forecasting Pack", new BigDecimal("36000"), stQualification, 30, LocalDate.now().plusDays(45), cust3, c3, empRep2, null);
        saveDeal("Kinetix Loyalty Integration", new BigDecimal("48000"), stProspecting, 15, LocalDate.now().plusDays(60), cust5, c5, empRep2, null);
        saveDeal("Legacy Migration Tier-1", new BigDecimal("29000"), stClosedLost, 0, LocalDate.now().minusDays(15), cust4, c4, empRep2, Instant.now().minus(15, ChronoUnit.DAYS));

        // 10. Tasks
        saveTask("Prepare Q1 Enterprise Renewal Deck", "Include usage metrics and ROI breakdown for Aether Dynamics.", LocalDateTime.now().plusDays(1).withHour(14).withMinute(0), "HIGH", "PENDING", empRep1, empSuper.getUser(), cust1, null, d5);
        saveTask("Follow up on Helios Security Questionnaire", "Send SOC2 Type II report to Julian Keller.", LocalDateTime.now().plusDays(2).withHour(10).withMinute(30), "HIGH", "IN_PROGRESS", empRep1, empManager.getUser(), cust4, null, d6);
        saveTask("Schedule Discovery Call with Peak Health", "Coordinate calendar invite with Rachel Greenwald.", LocalDateTime.now().plusHours(5), "MEDIUM", "PENDING", empRep1, empRep1.getUser(), null, l4, null);
        saveTask("Audit Support Ticket Escalations", "Review open SLA items for Vanguard Logistics.", LocalDateTime.now().plusDays(3).withHour(16).withMinute(0), "MEDIUM", "PENDING", empSupport, empAdmin.getUser(), cust2, null, null);
        saveTask("Send Final MSA to Sora Cloud", "Legal redlines approved; dispatch via DocuSign.", LocalDateTime.now().minusDays(1), "HIGH", "COMPLETED", empManager, empSuper.getUser(), null, l5, null);

        // 11. Activities
        saveActivity("CALL", "Executive Alignment Call with Aether", "Discussed EU rollout timeline and SSO requirements.", LocalDateTime.now().minusHours(4), 35, "Positive - Ready for contract", empRep1, cust1, null, d5);
        saveActivity("MEETING", "Quarterly Business Review - Vanguard", "Reviewed Q4 KPIs and APAC expansion scope.", LocalDateTime.now().plusDays(1).withHour(11).withMinute(0), 60, "Scheduled", empManager, cust2, null, null);
        saveActivity("MEETING", "Technical Architecture Workshop - Helios", "Deep dive on HIPAA & audit trail capabilities.", LocalDateTime.now().plusDays(2).withHour(15).withMinute(0), 45, "Scheduled", empRep1, cust4, null, d6);
        saveActivity("EMAIL", "Sent Proposal & Pricing Breakdown", "Shared 3-year enterprise tier pricing with Crescent Energy.", LocalDateTime.now().minusDays(1), null, "Delivered", empManager, null, l2, null);
        saveActivity("FOLLOW_UP", "Onboarding Check-in - Kinetix", "Verified data import and team training completion.", LocalDateTime.now().minusDays(2), 25, "Completed", empSupport, cust5, null, null);

        // 12. Notes
        saveNote("Procurement team prefers annual billing with Net-30 terms.", empRep1.getUser(), cust1, null, d5, true);
        saveNote("CTO is championing our platform over legacy incumbent.", empManager.getUser(), cust2, null, null, true);

        // 13. Notifications
        saveNotification(empSuper.getUser(), "Deal Closed Won", "Kinetix Omnichannel Expansion ($112,000) was marked Closed Won.", "SUCCESS", "/pipeline");
        saveNotification(empSuper.getUser(), "New High-Score Lead", "Kenji Takahashi (Sora Cloud) reached a lead score of 91.", "INFO", "/leads");
        saveNotification(empRep1.getUser(), "Task Due Tomorrow", "Prepare Q1 Enterprise Renewal Deck is due tomorrow at 2:00 PM.", "WARNING", "/tasks");

        // 14. System Settings
        saveSetting("company.name", "NEXUS Enterprise Systems", "COMPANY");
        saveSetting("company.email", "contact@nexuscrm.io", "COMPANY");
        saveSetting("company.phone", "+1 (415) 890-1000", "COMPANY");
        saveSetting("company.address", "548 Market St, Suite 400, San Francisco, CA 94104", "COMPANY");
        saveSetting("company.currency", "USD", "COMPANY");
        saveSetting("notifications.email_alerts", "true", "NOTIFICATIONS");
        saveSetting("notifications.deal_won_alerts", "true", "NOTIFICATIONS");
        saveSetting("notifications.daily_digest", "true", "NOTIFICATIONS");
        saveSetting("security.session_timeout_minutes", "480", "SECURITY");
        saveSetting("security.enforce_strong_passwords", "true", "SECURITY");
    }

    private Role saveRole(String name, String displayName, String desc, String perms) {
        Role r = new Role();
        r.setName(name);
        r.setDisplayName(displayName);
        r.setDescription(desc);
        r.setPermissionsJson(perms);
        return roleRepository.save(r);
    }

    private Department saveDepartment(String name, String desc) {
        Department d = new Department();
        d.setName(name);
        d.setDescription(desc);
        return departmentRepository.save(d);
    }

    private Employee createUserAndEmployee(String email, String fullName, Role role, Department dept,
                                           String jobTitle, String phone, BigDecimal target) {
        User u = new User();
        u.setEmail(email);
        u.setFullName(fullName);
        u.setPasswordHash(passwordEncoder.encode("Password@123"));
        u.setRole(role);
        u.setActive(true);
        u = userRepository.save(u);

        Employee e = new Employee();
        e.setUser(u);
        e.setDepartment(dept);
        e.setJobTitle(jobTitle);
        e.setPhone(phone);
        e.setHireDate(LocalDate.now().minusMonths(14));
        e.setMonthlyTarget(target);
        e.setStatus("ACTIVE");
        return employeeRepository.save(e);
    }

    private void saveLeadStatus(String name, int order, String color, boolean isDefault, boolean isConverted) {
        LeadStatus ls = new LeadStatus();
        ls.setName(name);
        ls.setDisplayOrder(order);
        ls.setColor(color);
        ls.setDefaultStatus(isDefault);
        ls.setConverted(isConverted);
        leadStatusRepository.save(ls);
    }

    private PipelineStage saveStage(String name, int order, int prob, String color, boolean won, boolean lost) {
        PipelineStage ps = new PipelineStage();
        ps.setName(name);
        ps.setDisplayOrder(order);
        ps.setDefaultProbability(prob);
        ps.setColor(color);
        ps.setClosedWon(won);
        ps.setClosedLost(lost);
        return pipelineStageRepository.save(ps);
    }

    private Company saveCompany(String name, String industry, String website, String phone, String city, String country,
                                BigDecimal rev, int count) {
        Company c = new Company();
        c.setName(name);
        c.setIndustry(industry);
        c.setWebsite(website);
        c.setPhone(phone);
        c.setCity(city);
        c.setCountry(country);
        c.setAnnualRevenue(rev);
        c.setEmployeeCount(count);
        return companyRepository.save(c);
    }

    private Customer saveCustomer(String first, String last, String email, String phone, Company comp, String title,
                                  String segment, String status, BigDecimal ltv, Employee mgr, String source, String notes) {
        Customer c = new Customer();
        c.setFirstName(first);
        c.setLastName(last);
        c.setEmail(email);
        c.setPhone(phone);
        c.setCompany(comp);
        c.setJobTitle(title);
        c.setSegment(segment);
        c.setStatus(status);
        c.setLifetimeValue(ltv);
        c.setAssignedManager(mgr);
        c.setLeadSource(source);
        c.setNotes(notes);
        return customerRepository.save(c);
    }

    private Lead saveLead(String name, String company, String email, String phone, String source, String status,
                          String priority, int score, BigDecimal val, Employee assigned, String notes) {
        Lead l = new Lead();
        l.setName(name);
        l.setCompanyName(company);
        l.setEmail(email);
        l.setPhone(phone);
        l.setSource(source);
        l.setStatus(status);
        l.setPriority(priority);
        l.setScore(score);
        l.setExpectedValue(val);
        l.setAssignedTo(assigned);
        l.setNotes(notes);
        return leadRepository.save(l);
    }

    private Deal saveDeal(String title, BigDecimal amount, PipelineStage stage, int prob, LocalDate closeDate,
                          Customer cust, Company comp, Employee assigned, Instant closedAt) {
        Deal d = new Deal();
        d.setTitle(title);
        d.setAmount(amount);
        d.setStage(stage);
        d.setProbability(prob);
        d.setExpectedCloseDate(closeDate);
        d.setCustomer(cust);
        d.setCompany(comp);
        d.setAssignedTo(assigned);
        d.setClosedAt(closedAt);
        return dealRepository.save(d);
    }

    private void saveTask(String title, String desc, LocalDateTime due, String priority, String status,
                          Employee assigned, User creator, Customer cust, Lead lead, Deal deal) {
        Task t = new Task();
        t.setTitle(title);
        t.setDescription(desc);
        t.setDueDate(due);
        t.setPriority(priority);
        t.setStatus(status);
        t.setAssignedTo(assigned);
        t.setCreatedBy(creator);
        t.setRelatedCustomer(cust);
        t.setRelatedLead(lead);
        t.setRelatedDeal(deal);
        if ("COMPLETED".equals(status)) {
            t.setCompletedAt(Instant.now());
        }
        taskRepository.save(t);
    }

    private void saveActivity(String type, String subject, String desc, LocalDateTime date, Integer dur,
                              String outcome, Employee emp, Customer cust, Lead lead, Deal deal) {
        Activity a = new Activity();
        a.setType(type);
        a.setSubject(subject);
        a.setDescription(desc);
        a.setActivityDate(date);
        a.setDurationMinutes(dur);
        a.setOutcome(outcome);
        a.setPerformedBy(emp);
        a.setCustomer(cust);
        a.setLead(lead);
        a.setDeal(deal);
        activityRepository.save(a);
    }

    private void saveNote(String content, User author, Customer cust, Lead lead, Deal deal, boolean internal) {
        Note n = new Note();
        n.setContent(content);
        n.setAuthor(author);
        n.setCustomer(cust);
        n.setLead(lead);
        n.setDeal(deal);
        n.setInternal(internal);
        noteRepository.save(n);
    }

    private void saveNotification(User user, String title, String message, String type, String link) {
        Notification n = new Notification();
        n.setUser(user);
        n.setTitle(title);
        n.setMessage(message);
        n.setType(type);
        n.setLink(link);
        notificationRepository.save(n);
    }

    private void saveSetting(String key, String value, String category) {
        SystemSetting s = new SystemSetting();
        s.setSettingKey(key);
        s.setSettingValue(value);
        s.setCategory(category);
        settingRepository.save(s);
    }
}
