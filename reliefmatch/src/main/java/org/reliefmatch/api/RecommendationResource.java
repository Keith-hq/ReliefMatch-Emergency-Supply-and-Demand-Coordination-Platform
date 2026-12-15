package org.reliefmatch.api;

import jakarta.inject.Inject;
import jakarta.enterprise.context.RequestScoped;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import org.reliefmatch.recommendation.ComparisonResult;
import org.reliefmatch.recommendation.RecommendationResult;
import org.reliefmatch.recommendation.RecommendationService;
import org.reliefmatch.security.CurrentUser;

@Path("/recommendations") @Consumes(MediaType.APPLICATION_JSON) @Produces(MediaType.APPLICATION_JSON)
@RequestScoped
public class RecommendationResource {
    @Inject CurrentUser currentUser;
    @Inject RecommendationService service;

    @POST @Path("/preview")
    public RecommendationResult preview(PreviewInput input){
        currentUser.requireCoordinator();
        try{return service.preview(input==null?null:input.weightProfile());}
        catch(IllegalArgumentException e){throw ApiException.badRequest("INVALID_WEIGHT_PROFILE",e.getMessage());}
    }
    @POST @Path("/compare")
    public ComparisonResult compare(){currentUser.requireCoordinator();return service.compare();}
    public record PreviewInput(String weightProfile){}
}
