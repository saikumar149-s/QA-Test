Feature: API health

  Scenario: Service responds
    When I send a GET request to "/health"
    Then the response status is 200