package org.reliefmatch.api;

import jakarta.inject.Inject;
import jakarta.enterprise.context.RequestScoped;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.PATCH;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.reliefmatch.service.AllocationService;
import org.reliefmatch.security.CurrentUser;

@Path("/allocations") @Consumes(MediaType.APPLICATION_JSON) @Produces(MediaType.APPLICATION_JSON)
@RequestScoped
public class AllocationResource {
    @Inject CurrentUser currentUser;
    @Inject AllocationService service;

    @POST public Response create(AllocationService.CreateRequest request){
        currentUser.requireCoordinator();
        AllocationService.Outcome outcome=service.create(request,currentUser.identity());
        return Response.status(outcome.replayed()?Response.Status.OK:Response.Status.CREATED).entity(outcome.result()).build();
    }
    @GET public java.util.List<AllocationService.AllocationView> list(){return service.list(currentUser.identity());}
    @PATCH @Path("/{id}/status")
    public AllocationService.AllocationView update(@PathParam("id")String id,AllocationService.StatusRequest request){
        currentUser.requireCoordinator(); if(request==null||request.status()==null)throw ApiException.badRequest("INVALID_STATUS","status 为必填项");
        return service.update(id,request.status(),currentUser.identity());
    }
}
