package org.reliefmatch.supply;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.LocalDate;
import org.eclipse.microprofile.openapi.annotations.media.Schema;

@Entity
@Table(name = "supply_batch")
public class SupplyBatch {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "organization_id", updatable = false)
    private long organizationId;
    @Column(updatable = false)
    private String category;
    @Column(updatable = false)
    private String unit;
    @Column(updatable = false)
    private String region;
    @Column(name = "initial_quantity", updatable = false)
    private int initialQuantity;
    @Column(name = "remaining_quantity")
    private int remainingQuantity;
    @Column(name = "expiry_date", updatable = false)
    private LocalDate expiryDate;
    @Version
    private long version;

    protected SupplyBatch() {}

    SupplyBatch(long organizationId, Registration registration) {
        this.organizationId = organizationId;
        category = registration.category();
        unit = registration.unit();
        region = registration.region();
        initialQuantity = registration.quantity();
        remainingQuantity = initialQuantity;
        expiryDate = registration.expiryDate();
    }

    @Schema(name = "SupplyBatch")
    public record View(Long id, long organizationId, String category, String unit, String region,
                       int initialQuantity, int remainingQuantity, LocalDate expiryDate, boolean available) {}

    public View snapshot(LocalDate today) {
        return new View(id, organizationId, category, unit, region, initialQuantity, remainingQuantity,
                expiryDate, remainingQuantity > 0 && !expiryDate.isBefore(today));
    }
}
