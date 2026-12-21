package com.nexus.crm.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "pipeline_stages")
public class PipelineStage extends BaseEntity {

    @Column(nullable = false, unique = true, length = 80)
    private String name;

    @Column(name = "display_order", nullable = false)
    private int displayOrder;

    @Column(name = "default_probability", nullable = false)
    private int defaultProbability = 20;

    @Column(nullable = false, length = 30)
    private String color = "#1E3A8A";

    @Column(name = "is_closed_won", nullable = false)
    private boolean closedWon = false;

    @Column(name = "is_closed_lost", nullable = false)
    private boolean closedLost = false;

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public int getDisplayOrder() { return displayOrder; }
    public void setDisplayOrder(int displayOrder) { this.displayOrder = displayOrder; }
    public int getDefaultProbability() { return defaultProbability; }
    public void setDefaultProbability(int defaultProbability) { this.defaultProbability = defaultProbability; }
    public String getColor() { return color; }
    public void setColor(String color) { this.color = color; }
    public boolean isClosedWon() { return closedWon; }
    public void setClosedWon(boolean closedWon) { this.closedWon = closedWon; }
    public boolean isClosedLost() { return closedLost; }
    public void setClosedLost(boolean closedLost) { this.closedLost = closedLost; }
}
