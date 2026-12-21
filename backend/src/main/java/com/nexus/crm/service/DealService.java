package com.nexus.crm.service;

import com.nexus.crm.dto.deal.DealDtos.*;
import com.nexus.crm.entity.*;
import com.nexus.crm.exception.ResourceNotFoundException;
import com.nexus.crm.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class DealService {

    private final DealRepository dealRepository;
    private final PipelineStageRepository stageRepository;
    private final CustomerRepository customerRepository;
    private final EmployeeRepository employeeRepository;
    private final ActivityRepository activityRepository;
    private final NotificationRepository notificationRepository;

    public DealService(
            DealRepository dealRepository,
            PipelineStageRepository stageRepository,
            CustomerRepository customerRepository,
            EmployeeRepository employeeRepository,
            ActivityRepository activityRepository,
            NotificationRepository notificationRepository
    ) {
        this.dealRepository = dealRepository;
        this.stageRepository = stageRepository;
        this.customerRepository = customerRepository;
        this.employeeRepository = employeeRepository;
        this.activityRepository = activityRepository;
        this.notificationRepository = notificationRepository;
    }

    @Transactional(readOnly = true)
    public PipelineBoardResponse getBoard() {
        List<StageDto> stages = stageRepository.findAllByOrderByDisplayOrderAsc().stream()
                .map(s -> new StageDto(s.getId(), s.getName(), s.getDisplayOrder(),
                        s.getDefaultProbability(), s.getColor(), s.isClosedWon(), s.isClosedLost()))
                .toList();

        List<Deal> all = dealRepository.findByDeletedFalseOrderByCreatedAtDesc();
        List<DealDto> deals = all.stream().map(this::toDto).toList();

        BigDecimal totalPipeline = all.stream()
                .filter(d -> !d.getStage().isClosedLost())
                .map(Deal::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal weightedForecast = all.stream()
                .filter(d -> !d.getStage().isClosedLost())
                .map(d -> d.getAmount().multiply(BigDecimal.valueOf(d.getProbability()))
                        .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal closedWonValue = all.stream()
                .filter(d -> d.getStage().isClosedWon())
                .map(Deal::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        long wonCount = all.stream().filter(d -> d.getStage().isClosedWon()).count();
        long lostCount = all.stream().filter(d -> d.getStage().isClosedLost()).count();
        double winRate = (wonCount + lostCount) > 0
                ? Math.round((wonCount * 1000.0) / (wonCount + lostCount)) / 10.0
                : 0.0;

        return new PipelineBoardResponse(stages, deals, totalPipeline, weightedForecast, closedWonValue, winRate);
    }

    @Transactional
    public DealDto create(DealRequest req, Long actorUserId) {
        Deal deal = new Deal();
        applyRequest(deal, req);
        deal = dealRepository.save(deal);
        handleStageSideEffects(deal, null, actorUserId);
        return toDto(deal);
    }

    @Transactional
    public DealDto update(Long id, DealRequest req, Long actorUserId) {
        Deal deal = findActive(id);
        PipelineStage prevStage = deal.getStage();
        applyRequest(deal, req);
        deal = dealRepository.save(deal);
        if (!prevStage.getId().equals(deal.getStage().getId())) {
            handleStageSideEffects(deal, prevStage, actorUserId);
        }
        return toDto(deal);
    }

    @Transactional
    public DealDto moveStage(Long id, Long stageId, Long actorUserId) {
        Deal deal = findActive(id);
        PipelineStage prevStage = deal.getStage();
        PipelineStage nextStage = stageRepository.findById(stageId)
                .orElseThrow(() -> new ResourceNotFoundException("PipelineStage", stageId));

        if (!prevStage.getId().equals(nextStage.getId())) {
            deal.setStage(nextStage);
            deal.setProbability(nextStage.getDefaultProbability());
            if (nextStage.isClosedWon() || nextStage.isClosedLost()) {
                deal.setClosedAt(Instant.now());
            } else {
                deal.setClosedAt(null);
            }
            deal = dealRepository.save(deal);
            handleStageSideEffects(deal, prevStage, actorUserId);
        }
        return toDto(deal);
    }

    @Transactional
    public void delete(Long id) {
        Deal deal = findActive(id);
        deal.setDeleted(true);
        dealRepository.save(deal);
    }

    private void handleStageSideEffects(Deal deal, PipelineStage prevStage, Long actorUserId) {
        Employee actor = employeeRepository.findByUserIdAndDeletedFalse(actorUserId).orElse(deal.getAssignedTo());

        if (deal.getStage().isClosedWon() && (prevStage == null || !prevStage.isClosedWon())) {
            deal.setClosedAt(Instant.now());
            deal.setProbability(100);
            dealRepository.save(deal);

            if (deal.getCustomer() != null) {
                Customer cust = deal.getCustomer();
                cust.setLifetimeValue(cust.getLifetimeValue().add(deal.getAmount()));
                customerRepository.save(cust);
            }

            if (deal.getAssignedTo() != null) {
                Notification notif = new Notification();
                notif.setUser(deal.getAssignedTo().getUser());
                notif.setTitle("Deal Closed Won!");
                notif.setMessage(deal.getTitle() + " ($" + deal.getAmount() + ") has been closed won.");
                notif.setType("SUCCESS");
                notif.setLink("/pipeline");
                notificationRepository.save(notif);
            }
        }

        Activity act = new Activity();
        act.setType("NOTE");
        act.setSubject(prevStage == null
                ? "Deal Created: " + deal.getTitle()
                : "Deal Moved: " + deal.getTitle() + " -> " + deal.getStage().getName());
        act.setDescription("Deal value: $" + deal.getAmount() + " (" + deal.getProbability() + "% probability)");
        act.setActivityDate(LocalDateTime.now());
        act.setOutcome(deal.getStage().getName());
        act.setPerformedBy(actor);
        act.setCustomer(deal.getCustomer());
        act.setDeal(deal);
        activityRepository.save(act);
    }

    private Deal findActive(Long id) {
        return dealRepository.findById(id)
                .filter(d -> !d.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Deal", id));
    }

    private void applyRequest(Deal deal, DealRequest req) {
        PipelineStage stage = stageRepository.findById(req.stageId())
                .orElseThrow(() -> new ResourceNotFoundException("PipelineStage", req.stageId()));
        deal.setTitle(req.title().trim());
        deal.setAmount(req.amount() != null ? req.amount() : BigDecimal.ZERO);
        deal.setStage(stage);
        deal.setProbability(req.probability() != null ? req.probability() : stage.getDefaultProbability());
        if (stage.isClosedWon() || stage.isClosedLost()) {
            if (deal.getClosedAt() == null) deal.setClosedAt(Instant.now());
        } else {
            deal.setClosedAt(null);
        }
        deal.setExpectedCloseDate(req.expectedCloseDate());
        deal.setDescription(req.description());

        if (req.customerId() != null) {
            Customer c = customerRepository.findById(req.customerId())
                    .orElseThrow(() -> new ResourceNotFoundException("Customer", req.customerId()));
            deal.setCustomer(c);
            deal.setCompany(c.getCompany());
        } else {
            deal.setCustomer(null);
            deal.setCompany(null);
        }

        if (req.assignedToId() != null) {
            deal.setAssignedTo(employeeRepository.findById(req.assignedToId())
                    .orElseThrow(() -> new ResourceNotFoundException("Employee", req.assignedToId())));
        } else {
            deal.setAssignedTo(null);
        }
    }

    public DealDto toDto(Deal d) {
        return new DealDto(
                d.getId(),
                d.getTitle(),
                d.getAmount(),
                d.getStage().getId(),
                d.getStage().getName(),
                d.getStage().getColor(),
                d.getStage().isClosedWon(),
                d.getStage().isClosedLost(),
                d.getProbability(),
                d.getExpectedCloseDate(),
                d.getCustomer() != null ? d.getCustomer().getId() : null,
                d.getCustomer() != null ? d.getCustomer().getFirstName() + " " + d.getCustomer().getLastName() : null,
                d.getCompany() != null ? d.getCompany().getId() : null,
                d.getCompany() != null ? d.getCompany().getName() : null,
                d.getAssignedTo() != null ? d.getAssignedTo().getId() : null,
                d.getAssignedTo() != null ? d.getAssignedTo().getUser().getFullName() : null,
                d.getDescription(),
                d.getClosedAt(),
                d.getCreatedAt()
        );
    }
}
