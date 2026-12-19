#!/usr/bin/env bash
# Loads sample candidates through the public API (so all validation/normalisation applies).
# Usage: scripts/seed.sh [base-url]   (default http://localhost:8090)
BASE="${1:-http://localhost:8090}/api/v1/candidates"
add() { curl -s -o /dev/null -w "%{http_code} $2\n" -X POST "$BASE" -H 'Content-Type: application/json' -d "$1"; }
add '{"firstName":"Aarav","lastName":"Sharma","email":"aarav.sharma@example.com","phone":"+91 98765 43210","currentTitle":"Senior Java Developer","currentCompany":"Infosys","location":"Bangalore","yearsOfExperience":8,"expectedSalary":3200000,"status":"INTERVIEW","skills":["java","spring","postgresql","kafka"],"notes":"Strong system design."}' aarav
add '{"firstName":"Priya","lastName":"Nair","email":"priya.nair@example.com","currentTitle":"Frontend Engineer","currentCompany":"Flipkart","location":"Bangalore","yearsOfExperience":4,"expectedSalary":2000000,"status":"SCREENING","skills":["react","typescript","css"]}' priya
add '{"firstName":"Rohan","lastName":"Mehta","email":"rohan.mehta@example.com","currentTitle":"Full Stack Developer","currentCompany":"Zoho","location":"Chennai","yearsOfExperience":6,"expectedSalary":2600000,"status":"OFFER","skills":["java","react","sql"]}' rohan
add '{"firstName":"Sneha","lastName":"Reddy","email":"sneha.reddy@example.com","currentTitle":"Data Engineer","currentCompany":"Swiggy","location":"Hyderabad","yearsOfExperience":5,"expectedSalary":2400000,"status":"NEW","skills":["python","spark","sql"]}' sneha
add '{"firstName":"Karan","lastName":"Verma","email":"karan.verma@example.com","currentTitle":"DevOps Engineer","currentCompany":"Paytm","location":"Noida","yearsOfExperience":7,"expectedSalary":2800000,"status":"HIRED","skills":["aws","docker","kubernetes"]}' karan
add '{"firstName":"Ananya","lastName":"Iyer","email":"ananya.iyer@example.com","currentTitle":"Junior Developer","currentCompany":"TCS","location":"Pune","yearsOfExperience":1,"expectedSalary":600000,"status":"REJECTED","skills":["java","sql"]}' ananya
add '{"firstName":"Vikram","lastName":"Singh","email":"vikram.singh@example.com","currentTitle":"Engineering Manager","currentCompany":"Amazon","location":"Bangalore","yearsOfExperience":14,"expectedSalary":6000000,"status":"INTERVIEW","skills":["java","leadership","aws"]}' vikram
add '{"firstName":"Meera","lastName":"Kapoor","email":"meera.kapoor@example.com","currentTitle":"QA Engineer","currentCompany":"Wipro","location":"Mumbai","yearsOfExperience":3,"expectedSalary":1200000,"status":"NEW","skills":["selenium","java","testing"]}' meera
