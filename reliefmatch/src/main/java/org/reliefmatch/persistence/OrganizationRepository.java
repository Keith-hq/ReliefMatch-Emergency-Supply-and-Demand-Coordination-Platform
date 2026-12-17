package org.reliefmatch.persistence;

import jakarta.ejb.Stateless;
import jakarta.ejb.TransactionAttribute;
import jakarta.ejb.TransactionAttributeType;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

@Stateless
public class OrganizationRepository {
    @PersistenceContext(unitName="reliefmatch") EntityManager entityManager;

    @TransactionAttribute(TransactionAttributeType.SUPPORTS)
    public OrganizationEntity find(String id){return entityManager.find(OrganizationEntity.class,id);}
}
