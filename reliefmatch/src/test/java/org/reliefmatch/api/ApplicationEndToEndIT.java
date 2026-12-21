package org.reliefmatch.api;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.*;

@Tag("integration")
class ApplicationEndToEndIT {
    private final HttpClient client=HttpClient.newHttpClient();
    private final String api=System.getProperty("reliefmatch.baseUrl","http://localhost:8080")+"/reliefmatch/api";
    private final String password=System.getenv().getOrDefault("DEMO_PASSWORD","DemoOnly-Password-123!");

    @Test void authenticatedBusinessFlowDatabaseConsistencyAndJmsNotifications() throws Exception {
        HttpResponse<String> ready=send("GET","/health/ready",null,null);
        assertEquals(200,ready.statusCode(),ready.body());
        assertEquals(200,send("GET","/health",null,null).statusCode());
        String coordinator=login("coord-demo"); String shelter=login("shelter-demo"); String northShelter=login("shelter-north-demo"); String supplier=login("supplier-demo");
        assertEquals(401,send("GET","/demands",null,null).statusCode());
        String suffix=UUID.randomUUID().toString(); String category="IT_WATER_"+suffix.replace("-","").substring(0,10);

        HttpResponse<String> shelters=send("GET","/organizations/shelters",coordinator,null);
        assertEquals(200,shelters.statusCode(),shelters.body());
        assertTrue(shelters.body().contains("shelter-01")); assertTrue(shelters.body().contains("shelter-02"));
        assertFalse(shelters.body().contains("supplier-01"));
        assertEquals(401,send("GET","/organizations/shelters",null,null).statusCode());
        assertEquals(403,send("GET","/organizations/shelters",shelter,null).statusCode());
        assertEquals(403,send("GET","/organizations/shelters",supplier,null).statusCode());
        String targetCategory="ORG_"+suffix.replace("-","").substring(0,10);
        JsonObject selectedDemand=postJson("/demands",coordinator,"organizationId","shelter-02","category",targetCategory,"unit","BOX","quantity",2,"urgency",2,"region","R2");
        String selectedDemandId=selectedDemand.getString("id");
        assertTrue(send("GET","/demands",northShelter,null).body().contains(selectedDemandId));
        assertFalse(send("GET","/demands",shelter,null).body().contains(selectedDemandId));

        JsonObject demand=postJson("/demands",coordinator,"organizationId","shelter-01","category",category,"unit","BOX","quantity",10,"urgency",3,"region","R1");
        String demandId=demand.getString("id");
        JsonObject batch=postJson("/supplies",supplier,"category",category,"unit","BOX","quantity",8,"expiryDate",LocalDate.of(2026,12,14).plusDays(25).toString(),"region","R2");
        String batchId=batch.getString("id");

        HttpResponse<String> compare=send("POST","/recommendations/compare",coordinator,"{}");
        assertEquals(200,compare.statusCode(),compare.body());
        assertTrue(compare.body().contains(demandId)); assertTrue(compare.body().contains(batchId));
        assertEquals(403,send("POST","/recommendations/compare",supplier,"{}").statusCode());

        String idem=UUID.randomUUID().toString(); String allocate=allocationBody(idem,demandId,batchId,4);
        HttpResponse<String> created=send("POST","/allocations",coordinator,allocate);
        assertEquals(201,created.statusCode(),created.body()); String allocationId=json(created.body()).getString("id");
        HttpResponse<String> replay=send("POST","/allocations",coordinator,allocate);
        assertEquals(200,replay.statusCode(),replay.body()); assertEquals(allocationId,json(replay.body()).getString("id"));
        assertError(send("POST","/allocations",coordinator,allocationBody(idem,demandId,batchId,3)),
                409, "IDEMPOTENCY_KEY_REUSED");

        assertTrue(send("GET","/demands",supplier,null).body().contains(demandId));
        assertTrue(send("GET","/supplies",shelter,null).body().contains(batchId));
        assertEquals(403,send("POST","/supplies",shelter,"{}" ).statusCode());
        assertEquals(200,send("PATCH","/allocations/"+allocationId+"/status",coordinator,"{\"status\":\"IN_TRANSIT\"}").statusCode());
        assertEquals(200,send("PATCH","/allocations/"+allocationId+"/status",coordinator,"{\"status\":\"DELIVERED\"}").statusCode());
        assertEquals(409,send("PATCH","/allocations/"+allocationId+"/status",coordinator,"{\"status\":\"CANCELLED\"}").statusCode());

        String cancelKey=UUID.randomUUID().toString();
        HttpResponse<String> cancelAllocation=send("POST","/allocations",coordinator,allocationBody(cancelKey,demandId,batchId,1));
        assertEquals(201,cancelAllocation.statusCode(),cancelAllocation.body());
        String cancelId=json(cancelAllocation.body()).getString("id");
        assertEquals(200,send("PATCH","/allocations/"+cancelId+"/status",coordinator,"{\"status\":\"CANCELLED\"}").statusCode());
        assertEquals(409,send("PATCH","/allocations/"+cancelId+"/status",coordinator,"{\"status\":\"CANCELLED\"}").statusCode());
        assertTrue(send("GET","/supplies",supplier,null).body().contains("\"remainingQuantity\":4"));
        assertTrue(send("GET","/demands",shelter,null).body().contains("\"allocated\":4"));

        assertConcurrentLimit(coordinator,category+"_RACE",suffix);
        awaitNotifications(coordinator,shelter,supplier,category);

        assertEquals(204,send("POST","/auth/logout",coordinator,null).statusCode());
        assertEquals(401,send("GET","/auth/me",coordinator,null).statusCode());
        assertEquals(204,send("POST","/auth/logout",northShelter,null).statusCode());
    }

    @Test void supplyValidationUsesTheBusinessDateAndExactQuantities() throws Exception {
        String supplier = login("supplier-demo");
        try {
            LocalDate today = businessDate();
            String template = """
                    {"category":"WATER","unit":"BOX","quantity":%s,"expiryDate":"%s","region":"R1"}
                    """;
            assertError(send("POST", "/supplies", supplier, template.formatted("1.5", today.plusDays(1))),
                    400, "INVALID_SUPPLY");
            assertError(send("POST", "/supplies", supplier, template.formatted("1", today.minusDays(1))),
                    400, "INVALID_SUPPLY");
            HttpResponse<String> valid = send("POST", "/supplies", supplier, template.formatted("1", today));
            assertEquals(201, valid.statusCode(), valid.body());
        } finally {
            send("POST", "/auth/logout", supplier, null);
        }
    }

    @Test void reusedKeyTakesPrecedenceOverInsufficientStock() throws Exception {
        String coordinator = login("coord-demo");
        String supplier = login("supplier-demo");
        try {
            String category = "IDEM_" + UUID.randomUUID();
            String demand = postJson("/demands", coordinator, "organizationId", "shelter-01",
                    "category", category, "unit", "BOX", "quantity", 5, "urgency", 2, "region", "R1").getString("id");
            String batch = postJson("/supplies", supplier, "category", category, "unit", "BOX", "quantity", 1,
                    "expiryDate", businessDate().toString(), "region", "R1").getString("id");
            String key = UUID.randomUUID().toString();
            String original = allocationBody(key, demand, batch, 1);
            var created = send("POST", "/allocations", coordinator, original);
            assertEquals(201, created.statusCode(), created.body());
            var replay = send("POST", "/allocations", coordinator, original);
            assertEquals(200, replay.statusCode(), replay.body());
            assertEquals(json(created.body()).getString("id"), json(replay.body()).getString("id"));

            // The demand can still accept two units, but the first allocation depleted the batch.
            assertError(send("POST", "/allocations", coordinator, allocationBody(key, demand, batch, 2)),
                    409, "IDEMPOTENCY_KEY_REUSED");
            assertError(send("POST", "/allocations", coordinator, allocationBody(UUID.randomUUID().toString(), demand, batch, 2)),
                    409, "INSUFFICIENT_STOCK");
            assertCounter("/supplies/" + batch, coordinator, "remainingQuantity", 0);
            assertCounter("/demands/" + demand, coordinator, "allocated", 1);
        } finally {
            send("POST", "/auth/logout", supplier, null);
            send("POST", "/auth/logout", coordinator, null);
        }
    }

    private LocalDate businessDate() throws Exception {
        var ready = send("GET", "/health/ready", null, null);
        assertEquals(200, ready.statusCode(), ready.body());
        return LocalDate.parse(optionalStringField(ready.body(), "businessDate"));
    }

    private static void assertError(HttpResponse<String> response, int status, String code) {
        assertEquals(status, response.statusCode(), response.body());
        assertEquals(code, optionalStringField(response.body(), "code"), response.body());
    }

    private void assertCounter(String path, String token, String field, int value) throws Exception {
        var result = send("GET", path, token, null);
        assertEquals(200, result.statusCode(), result.body());
        assertTrue(result.body().matches("(?s).*\"" + field + "\"\\s*:\\s*" + value + "\\s*[,}].*"), result.body());
    }

    private void assertConcurrentLimit(String coordinator,String category,String suffix)throws Exception{
        JsonObject demand=postJson("/demands",coordinator,"organizationId","shelter-01","category",category,"unit","BOX","quantity",1,"urgency",2,"region","R1");
        JsonObject batch=postJson("/supplies",login("supplier-demo"),"category",category,"unit","BOX","quantity",1,"expiryDate",LocalDate.of(2026,12,14).plusDays(10).toString(),"region","R1");
        var pool=Executors.newFixedThreadPool(8);
        try{
            List<java.util.concurrent.Future<Integer>> futures=new ArrayList<>();
            for(int i=0;i<8;i++){String key=suffix+"-race-"+i;futures.add(pool.submit(()->send("POST","/allocations",coordinator,allocationBody(key,demand.getString("id"),batch.getString("id"),1)).statusCode()));}
            long successes=0; for(var future:futures){int status=future.get(30,TimeUnit.SECONDS);if(status==201)successes++;else assertEquals(409,status,"unexpected concurrent allocation response");}
            assertEquals(1,successes,"finite stock and demand may be allocated only once");
        }finally{pool.shutdownNow();}
    }

    private void awaitNotifications(String coordinator,String shelter,String supplier,String category)throws Exception{
        long until=System.nanoTime()+TimeUnit.SECONDS.toNanos(35);
        while(System.nanoTime()<until){
            if(hasExpectedNotifications(coordinator,category)&&hasExpectedNotifications(shelter,category)&&hasExpectedNotifications(supplier,category))return;
            Thread.sleep(500);
        }
        fail("JMS notifications for this run's allocations did not reach every target role");
    }
    private boolean hasExpectedNotifications(String token,String category)throws Exception{
        String body=send("GET","/notifications",token,null).body();
        return countCategory(body,category)>=3&&countCategory(body,category+"_RACE")>=1;
    }
    private static int countCategory(String body,String category){
        String pattern="\\\"category\\\"\\s*:\\s*\\\""+java.util.regex.Pattern.quote(category)+"\\\"";
        return (int)java.util.regex.Pattern.compile(pattern).matcher(body).results().count();
    }
    private String login(String username)throws Exception{
        HttpResponse<String> response=send("POST","/auth/login",null,"{\"username\":\""+username+"\",\"password\":\""+password+"\"}");
        assertEquals(200,response.statusCode(),response.body());return json(response.body()).getString("accessToken");
    }
    private JsonObject postJson(String path,String token,Object... pairs)throws Exception{
        StringBuilder body=new StringBuilder("{");for(int i=0;i<pairs.length;i+=2){if(i>0)body.append(',');body.append('"').append(pairs[i]).append("\":");Object value=pairs[i+1];if(value instanceof Number)body.append(value);else body.append('"').append(value).append('"');}body.append('}');
        HttpResponse<String> response=send("POST",path,token,body.toString());assertEquals(201,response.statusCode(),response.body());return json(response.body());
    }
    private HttpResponse<String> send(String method,String path,String token,String body)throws Exception{
        HttpRequest.Builder builder=HttpRequest.newBuilder(URI.create(api+path));if(token!=null)builder.header("Authorization","Bearer "+token);
        if(body==null)builder.method(method,HttpRequest.BodyPublishers.noBody());else builder.header("Content-Type","application/json").method(method,HttpRequest.BodyPublishers.ofString(body));
        return client.send(builder.build(),HttpResponse.BodyHandlers.ofString());
    }
    private static JsonObject json(String body){
        String id=optionalStringField(body,"id");String token=optionalStringField(body,"accessToken");
        return new JsonObject(id,token);
    }
    private static String optionalStringField(String body,String field){
        var matcher=java.util.regex.Pattern.compile("\\\""+field+"\\\"\\s*:\\s*\\\"([^\\\"]*)\\\"").matcher(body);
        return matcher.find()?matcher.group(1):null;
    }
    private record JsonObject(String id,String accessToken){String getString(String field){String value=switch(field){case "id"->id;case "accessToken"->accessToken;default->throw new IllegalArgumentException(field);};if(value==null)throw new AssertionError("Missing JSON string field "+field);return value;}}
    private static String allocationBody(String key,String demand,String batch,int quantity){return "{\"idempotencyKey\":\""+key+"\",\"demandId\":\""+demand+"\",\"supplyBatchId\":\""+batch+"\",\"quantity\":"+quantity+"}";}
}
