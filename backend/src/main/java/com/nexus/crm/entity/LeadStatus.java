package com.nexus.crm.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "lead_statuses")
public class LeadStatus extends BaseEntity {

    @Column(nullable = false, unique = true, length = 60)
    private String name;

    @Column(name = "display_order", nullable = false)
    private int displayOrder;

    @Column(nullable = false, length = 30)
    private String color = "#3B82F6";

    @Column(name = "is_default", nullable = false)
    private boolean defaultStatus = false;

    @Column(name = "is_converted", nullable = false)
    private boolean converted = false;

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public int getDisplayOrder() { return displayOrder; }
    public void setDisplayOrder(int displayOrder) { this.displayOrder = displayOrder; }
    public String getColor() { return color; }
    public void setColor(String color) { this.color = color; }
    public boolean isDefaultStatus() { return defaultStatus; }
    public void setDefaultStatus(boolean defaultStatus) { this.defaultStatus = defaultStatus; }
    public boolean isConverted() { return converted; }
    public void setConverted(boolean converted) { this.converted = converted; }
}
