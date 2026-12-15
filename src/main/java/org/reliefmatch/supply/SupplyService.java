package org.reliefmatch.supply;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.json.JsonObject;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.transaction.Transactional;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import org.reliefmatch.auth.UserSession;
import static org.reliefmatch.api.ApiError.invalid;
import static org.reliefmatch.auth.Identity.Role.COORDINATOR;
import static org.reliefmatch.auth.Identity.Role.PROVIDER;

@ApplicationScoped
public class SupplyService {
    private static final ZoneId BUSINESS_ZONE = ZoneId.of("Asia/Shanghai");

    @PersistenceContext
    EntityManager entities;

    @Inject
    UserSession session;

    @Transactional
    public SupplyBatch.View register(JsonObject input) {
        var provider = session.require(PROVIDER);
        var today = LocalDate.now(BUSINESS_ZONE);
        var batch = new SupplyBatch(provider.organizationId(), Registration.parse(input, today));
        entities.persist(batch);
        return batch.snapshot(today);
    }

    public List<SupplyBatch.View> list(boolean availableOnly, int limit, int offset) {
        var viewer = session.require(PROVIDER, COORDINATOR);
        if (limit < 1 || limit > 100 || offset < 0) {
            throw invalid("Use limit 1 to 100 and a non-negative offset.");
        }
        var today = LocalDate.now(BUSINESS_ZONE);
        String jpql = "SELECT b FROM SupplyBatch b WHERE 1=1";
        if (viewer.role() == PROVIDER) {
            jpql += " AND b.organizationId = :owner";
        }
        if (availableOnly) {
            jpql += " AND b.remainingQuantity > 0 AND b.expiryDate >= :today";
        }
        var query = entities.createQuery(jpql + " ORDER BY b.id", SupplyBatch.class);
        if (viewer.role() == PROVIDER) {
            query.setParameter("owner", viewer.organizationId());
        }
        if (availableOnly) {
            query.setParameter("today", today);
        }
        return query.setFirstResult(offset).setMaxResults(limit).getResultList().stream()
                .map(batch -> batch.snapshot(today)).toList();
    }
}
