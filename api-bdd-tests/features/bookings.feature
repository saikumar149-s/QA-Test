@regression
Feature: Bookings API
 
  Background:
    Given I am logged in as "bob"
 
  @smoke
  Scenario: Create a booking
    Given I have a valid booking payload
    When I send a POST request to "/bookings" with the payload
    Then the response status is 201
    And the response field "status" equals "active"
    And the booking exists in the database with status "active"
    When I delete the booking I just created
    Then the response status is 204
    And the booking is released in the database
 
  Scenario: Booking with missing fields is rejected
    When I send a POST request to "/bookings" with body:
      """
      { "start_hour": 11, "end_hour": 12 }
      """
    Then the response status is 422
 
  Scenario: Deleting an unknown booking returns 404
    When I send a DELETE request to "/bookings/999999"
    Then the response status is 404
    And the response field "error" equals "Booking not found"