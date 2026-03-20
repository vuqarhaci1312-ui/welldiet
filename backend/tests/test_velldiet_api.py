"""
Velldiet API Backend Tests
Tests all API endpoints: auth, user, daily tracking, meals, fitness, chat, feed
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('EXPO_PUBLIC_BACKEND_URL', '').rstrip('/')
if not BASE_URL:
    pytest.skip("EXPO_PUBLIC_BACKEND_URL not set", allow_module_level=True)

# Test data
TEST_PASSWORD = "TestPass123!"
TEST_NAME = "Test User"

@pytest.fixture(scope="module")
def api_client():
    """Shared requests session"""
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session

@pytest.fixture(scope="module")
def test_user_email():
    """Generate unique email for this test run"""
    return f"test_{uuid.uuid4().hex[:8]}@velldiet.test"

@pytest.fixture(scope="module")
def auth_token(api_client, test_user_email):
    """Register a test user and return auth token"""
    response = api_client.post(f"{BASE_URL}/api/auth/register", json={
        "name": TEST_NAME,
        "email": test_user_email,
        "password": TEST_PASSWORD
    })
    assert response.status_code == 200, f"Registration failed: {response.text}"
    data = response.json()
    assert "token" in data
    assert "user" in data
    return data["token"]

@pytest.fixture(scope="module")
def auth_headers(auth_token):
    """Headers with auth token"""
    return {"Authorization": f"Bearer {auth_token}"}


class TestHealthCheck:
    """Basic health check"""
    
    def test_api_root(self, api_client):
        response = api_client.get(f"{BASE_URL}/api/")
        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        assert "Velldiet" in data["message"]


class TestAuth:
    """Authentication endpoints"""
    
    def test_register_success(self, api_client):
        email = f"test_{uuid.uuid4().hex[:8]}@velldiet.test"
        response = api_client.post(f"{BASE_URL}/api/auth/register", json={
            "name": "New User",
            "email": email,
            "password": "Pass123!"
        })
        assert response.status_code == 200
        data = response.json()
        assert "token" in data
        assert "user" in data
        assert data["user"]["email"] == email
        assert data["user"]["onboarding_complete"] == False
    
    def test_register_duplicate_email(self, api_client):
        # Register first time
        email = f"duplicate_{uuid.uuid4().hex[:8]}@velldiet.test"
        response1 = api_client.post(f"{BASE_URL}/api/auth/register", json={
            "name": TEST_NAME,
            "email": email,
            "password": TEST_PASSWORD
        })
        assert response1.status_code == 200
        
        # Try to register again with same email
        response2 = api_client.post(f"{BASE_URL}/api/auth/register", json={
            "name": "Another User",
            "email": email,
            "password": "DifferentPass123"
        })
        assert response2.status_code == 400
        assert "artıq qeydiyyatdan keçib" in response2.json()["detail"]
    
    def test_login_success(self, api_client, test_user_email):
        response = api_client.post(f"{BASE_URL}/api/auth/login", json={
            "email": test_user_email,
            "password": TEST_PASSWORD
        })
        assert response.status_code == 200
        data = response.json()
        assert "token" in data
        assert "user" in data
        assert data["user"]["email"] == test_user_email
    
    def test_login_wrong_password(self, api_client, test_user_email):
        response = api_client.post(f"{BASE_URL}/api/auth/login", json={
            "email": test_user_email,
            "password": "WrongPassword"
        })
        assert response.status_code == 401
        assert "yanlışdır" in response.json()["detail"]
    
    def test_login_nonexistent_user(self, api_client):
        response = api_client.post(f"{BASE_URL}/api/auth/login", json={
            "email": "nonexistent@test.com",
            "password": "Pass123"
        })
        assert response.status_code == 401


class TestUserProfile:
    """User profile endpoints"""
    
    def test_get_profile(self, api_client, auth_headers, test_user_email):
        response = api_client.get(f"{BASE_URL}/api/user/profile", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert data["email"] == test_user_email
        assert "password" not in data
        assert "onboarding_complete" in data
    
    def test_get_profile_no_auth(self, api_client):
        response = api_client.get(f"{BASE_URL}/api/user/profile")
        assert response.status_code == 403


class TestOnboarding:
    """Onboarding flow"""
    
    def test_save_onboarding(self, api_client, auth_headers):
        onboarding_data = {
            "goal": "lose",
            "weight": 85.5,
            "height": 175,
            "goal_weight": 75.0,
            "age": 28,
            "gender": "male",
            "activity_level": "moderate",
            "food_preferences": ["Qlutensiz", "Südsüz"]
        }
        response = api_client.post(f"{BASE_URL}/api/user/onboarding", json=onboarding_data, headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        
        # Check calculated values
        assert "daily_calories" in data
        assert "protein_g" in data
        assert "carb_g" in data
        assert "fat_g" in data
        assert "bmi" in data
        assert "bmr" in data
        assert "tdee" in data
        assert "weeks_estimate" in data
        assert "dietitian" in data
        
        # Verify user profile updated
        profile_response = api_client.get(f"{BASE_URL}/api/user/profile", headers=auth_headers)
        profile = profile_response.json()
        assert profile["onboarding_complete"] == True
        assert profile["start_weight"] == 85.5
        assert profile["goal_weight"] == 75.0


class TestDailyTracking:
    """Daily tracking endpoints"""
    
    def test_get_today(self, api_client, auth_headers):
        response = api_client.get(f"{BASE_URL}/api/daily/today", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert "date" in data
        assert "water_ml" in data
        assert "steps" in data
        assert "calories_consumed" in data
        assert "calories_target" in data
    
    def test_log_water(self, api_client, auth_headers):
        response = api_client.post(f"{BASE_URL}/api/daily/water", json={"amount_ml": 250}, headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert data["water_ml"] >= 250
        assert data["water_glasses"] >= 1
    
    def test_log_weight(self, api_client, auth_headers):
        response = api_client.post(f"{BASE_URL}/api/daily/weight", json={"weight": 84.5}, headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert data["success"] == True
        assert data["weight"] == 84.5
        
        # Verify weight logged in daily
        daily_response = api_client.get(f"{BASE_URL}/api/daily/today", headers=auth_headers)
        daily = daily_response.json()
        assert daily["weight_logged"] == True
    
    def test_log_mood(self, api_client, auth_headers):
        response = api_client.post(f"{BASE_URL}/api/daily/mood", json={"mood": 4, "note": "Feeling great!"}, headers=auth_headers)
        assert response.status_code == 200
        assert response.json()["success"] == True
    
    def test_get_weight_history(self, api_client, auth_headers):
        response = api_client.get(f"{BASE_URL}/api/daily/weight-history", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)


class TestMeals:
    """Meal endpoints"""
    
    def test_get_today_meals(self, api_client, auth_headers):
        response = api_client.get(f"{BASE_URL}/api/meals/today", headers=auth_headers)
        assert response.status_code == 200
        meals = response.json()
        assert isinstance(meals, list)
        assert len(meals) == 3  # breakfast, lunch, dinner
        
        for meal in meals:
            assert "id" in meal
            assert "type" in meal
            assert meal["type"] in ["breakfast", "lunch", "dinner"]
            assert "name" in meal
            assert "calories" in meal
            assert "protein" in meal
            assert "carbs" in meal
            assert "fat" in meal
            assert "ingredients" in meal
            assert "status" in meal
    
    def test_confirm_meal(self, api_client, auth_headers):
        # Get meals first
        meals_response = api_client.get(f"{BASE_URL}/api/meals/today", headers=auth_headers)
        meals = meals_response.json()
        assert len(meals) > 0
        
        meal_id = meals[0]["id"]
        response = api_client.post(f"{BASE_URL}/api/meals/confirm", json={
            "meal_id": meal_id,
            "status": "eaten"
        }, headers=auth_headers)
        assert response.status_code == 200
        assert response.json()["success"] == True
        
        # Verify daily calories updated
        daily_response = api_client.get(f"{BASE_URL}/api/daily/today", headers=auth_headers)
        daily = daily_response.json()
        assert daily["calories_consumed"] > 0
        assert daily["meals_confirmed"] >= 1


class TestFitness:
    """Fitness endpoints"""
    
    def test_get_fitness_plan(self, api_client, auth_headers):
        response = api_client.get(f"{BASE_URL}/api/fitness/plan", headers=auth_headers)
        assert response.status_code == 200
        plan = response.json()
        assert isinstance(plan, list)
        assert len(plan) == 7  # 7 days
        
        for workout in plan:
            assert "id" in workout
            assert "day" in workout
            assert "type" in workout
            assert "title" in workout
            assert "duration" in workout
            assert "difficulty" in workout
            assert "calories_est" in workout
    
    def test_complete_workout(self, api_client, auth_headers):
        # Get plan first
        plan_response = api_client.get(f"{BASE_URL}/api/fitness/plan", headers=auth_headers)
        plan = plan_response.json()
        assert len(plan) > 0
        
        workout_id = plan[0]["id"]
        response = api_client.post(f"{BASE_URL}/api/fitness/workout/complete", json={
            "workout_id": workout_id,
            "duration_min": 45,
            "calories_burned": 300,
            "rating": 4
        }, headers=auth_headers)
        assert response.status_code == 200
        assert response.json()["success"] == True


class TestChat:
    """Chat endpoints"""
    
    def test_get_experts(self, api_client, auth_headers):
        response = api_client.get(f"{BASE_URL}/api/experts", headers=auth_headers)
        assert response.status_code == 200
        experts = response.json()
        assert isinstance(experts, list)
        assert len(experts) == 3  # dietitian, trainer, psychologist
        
        for expert in experts:
            assert "id" in expert
            assert "name" in expert
            assert "title" in expert
    
    def test_get_messages_dietitian(self, api_client, auth_headers):
        response = api_client.get(f"{BASE_URL}/api/chat/messages/dietitian", headers=auth_headers)
        assert response.status_code == 200
        messages = response.json()
        assert isinstance(messages, list)
        # Should have welcome message
        assert len(messages) >= 1
        assert messages[0]["sender"] == "expert"
    
    def test_send_message_to_dietitian(self, api_client, auth_headers):
        response = api_client.post(f"{BASE_URL}/api/chat/messages", json={
            "expert_type": "dietitian",
            "message": "Salam, mən daha çox zülal qəbul etməliyəm?"
        }, headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert "user_message" in data
        assert "expert_message" in data
        assert data["user_message"]["sender"] == "user"
        assert data["expert_message"]["sender"] == "expert"
    
    def test_send_message_to_ai(self, api_client, auth_headers):
        """Test AI chat with GPT-5.2"""
        response = api_client.post(f"{BASE_URL}/api/chat/messages", json={
            "expert_type": "ai",
            "message": "Salam, mənə kömək edə bilərsən?"
        }, headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert "user_message" in data
        assert "expert_message" in data
        # AI should respond (not just template)
        assert len(data["expert_message"]["text"]) > 10


class TestFeed:
    """Feed endpoints"""
    
    def test_get_feed(self, api_client, auth_headers):
        response = api_client.get(f"{BASE_URL}/api/feed", headers=auth_headers)
        assert response.status_code == 200
        feed = response.json()
        assert isinstance(feed, list)
        assert len(feed) > 0
        
        for item in feed:
            assert "id" in item
            assert "type" in item
            assert "title" in item
            assert "text" in item
            assert "likes" in item
    
    def test_like_feed_item(self, api_client, auth_headers):
        # Get feed first
        feed_response = api_client.get(f"{BASE_URL}/api/feed", headers=auth_headers)
        feed = feed_response.json()
        assert len(feed) > 0
        
        item_id = feed[0]["id"]
        initial_likes = feed[0]["likes"]
        
        response = api_client.post(f"{BASE_URL}/api/feed/{item_id}/like", headers=auth_headers)
        assert response.status_code == 200
        assert response.json()["success"] == True
        
        # Verify likes increased
        feed_response2 = api_client.get(f"{BASE_URL}/api/feed", headers=auth_headers)
        feed2 = feed_response2.json()
        updated_item = next(i for i in feed2 if i["id"] == item_id)
        assert updated_item["likes"] == initial_likes + 1


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
