package org.reliefmatch.supply;

import jakarta.enterprise.context.RequestScoped;
import jakarta.inject.Inject;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DefaultValue;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.util.List;
import org.eclipse.microprofile.openapi.annotations.Operation;
import org.eclipse.microprofile.openapi.annotations.enums.SchemaType;
import org.eclipse.microprofile.openapi.annotations.media.Content;
import org.eclipse.microprofile.openapi.annotations.media.ExampleObject;
import org.eclipse.microprofile.openapi.annotations.media.Schema;
import org.eclipse.microprofile.openapi.annotations.parameters.Parameter;
import org.eclipse.microprofile.openapi.annotations.parameters.RequestBody;
import org.eclipse.microprofile.openapi.annotations.responses.APIResponse;
import org.eclipse.microprofile.openapi.annotations.security.SecurityRequirement;
import org.reliefmatch.api.ApiError;
import org.reliefmatch.api.JsonBody;
import static org.reliefmatch.api.ApiError.invalid;

@RequestScoped
@Path("supplies")
@Produces(MediaType.APPLICATION_JSON)
@SecurityRequirement(name = "session")
@APIResponse(responseCode = "400", description = "Invalid input", content = @Content(
        schema = @Schema(implementation = ApiError.class), examples = @ExampleObject(name = "invalidQuantity", value =
        """
        {"code":"INVALID_INPUT","message":"Quantity must be positive.","requestId":"ee02ab84-4108-4c8d-87b5-4700e8572ef5"}
        """)))
@APIResponse(responseCode = "401", description = "Login required",
        content = @Content(schema = @Schema(implementation = ApiError.class)))
@APIResponse(responseCode = "403", description = "Role denied",
        content = @Content(schema = @Schema(implementation = ApiError.class)))
public class SupplyResource {
    @Inject
    SupplyService service;

    @GET
    @Operation(summary = "List own organisation's batches or all batches for coordinators, ordered by ID")
    @APIResponse(responseCode = "200", description = "Visible inventory", content = @Content(
            schema = @Schema(type = SchemaType.ARRAY, implementation = SupplyBatch.View.class)))
    public List<SupplyBatch.View> list(
            @Parameter(description = "Only in-stock batches valid today in Asia/Shanghai", schema = @Schema(type = SchemaType.BOOLEAN))
            @QueryParam("availableOnly") @DefaultValue("false") String availableOnly,
            @Parameter(schema = @Schema(type = SchemaType.INTEGER, minimum = "1", maximum = "100"))
            @QueryParam("limit") @DefaultValue("50") String limit,
            @Parameter(schema = @Schema(type = SchemaType.INTEGER, minimum = "0"))
            @QueryParam("offset") @DefaultValue("0") String offset) {
        if (!"true".equals(availableOnly) && !"false".equals(availableOnly)) {
            throw invalid("Use true or false for availableOnly.");
        }
        try {
            return service.list(Boolean.parseBoolean(availableOnly), Integer.parseInt(limit), Integer.parseInt(offset));
        } catch (NumberFormatException badPage) {
            throw invalid("Use integers for limit and offset.");
        }
    }

    @POST
    @Consumes(MediaType.APPLICATION_JSON)
    @Operation(summary = "Register a new batch for the signed-in provider's organisation")
    @RequestBody(required = true, content = @Content(schema = @Schema(implementation = Registration.class),
            examples = @ExampleObject(name = "water", value = """
                    {"category":"WATER","unit":"BOX","quantity":12,"region":"NORTH","expiryDate":"2030-06-01"}
                    """)))
    @APIResponse(responseCode = "201", description = "Registered batch", content = @Content(
            schema = @Schema(implementation = SupplyBatch.View.class)))
    public Response register(String input) {
        return Response.status(Response.Status.CREATED).entity(service.register(JsonBody.parse(input))).build();
    }
}
