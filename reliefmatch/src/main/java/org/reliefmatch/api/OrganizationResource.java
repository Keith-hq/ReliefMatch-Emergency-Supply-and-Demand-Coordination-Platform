package org.reliefmatch.api;

import jakarta.enterprise.context.RequestScoped;
import jakarta.inject.Inject;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import org.reliefmatch.domain.OrganizationType;
import org.reliefmatch.persistence.OrganizationEntity;
import org.reliefmatch.persistence.OrganizationRepository;
import org.reliefmatch.security.CurrentUser;

import java.util.List;

@Path("/organizations")
@Produces(MediaType.APPLICATION_JSON)
@RequestScoped
public class OrganizationResource {
    @Inject CurrentUser currentUser;
    @Inject OrganizationRepository organizations;

    @GET @Path("/shelters")
    public List<OrganizationView> shelters(){
        currentUser.requireCoordinator();
        return organizations.findByType(OrganizationType.SHELTER).stream()
                .map(OrganizationResource::view)
                .toList();
    }

    private static OrganizationView view(OrganizationEntity organization){
        return new OrganizationView(organization.id(),organization.name(),organization.region());
    }

    public record OrganizationView(String id,String name,String region){}
}
