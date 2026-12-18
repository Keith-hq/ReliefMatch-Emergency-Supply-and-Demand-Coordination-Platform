package org.reliefmatch.persistence;

import jakarta.ejb.Stateless;
import jakarta.ejb.TransactionAttribute;
import jakarta.ejb.TransactionAttributeType;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.reliefmatch.domain.OrganizationType;

import java.util.List;

@Stateless
public class OrganizationRepository {
    @PersistenceContext(unitName="reliefmatch") EntityManager entityManager;

    @TransactionAttribute(TransactionAttributeType.SUPPORTS)
    public OrganizationEntity find(String id){return entityManager.find(OrganizationEntity.class,id);}

    @TransactionAttribute(TransactionAttributeType.SUPPORTS)
    public List<OrganizationEntity> findByType(OrganizationType type){
        return entityManager.createQuery("select organization from OrganizationEntity organization where organization.type = :type order by organization.name, organization.id",OrganizationEntity.class)
                .setParameter("type",type.name()).getResultList();
    }
}
