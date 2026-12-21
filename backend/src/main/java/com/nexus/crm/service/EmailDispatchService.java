package com.nexus.crm.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/**
 * Modular email dispatch abstraction so external providers (SendGrid, AWS SES, SMTP)
 * can be plugged in without changing CRM communication workflows.
 */
public interface EmailDispatchService {
    void dispatchEmail(String toEmail, String subject, String body);

    @Service
    class ModularLogEmailDispatchService implements EmailDispatchService {
        private static final Logger log = LoggerFactory.getLogger(ModularLogEmailDispatchService.class);

        @Override
        public void dispatchEmail(String toEmail, String subject, String body) {
            log.info("[MODULAR EMAIL DISPATCH] To: {}, Subject: {}", toEmail, subject);
        }
    }
}
