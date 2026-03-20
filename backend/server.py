from fastapi import FastAPI, APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = "velldiet_secret_key_2025_az_secure_32b!"
JWT_ALGORITHM = "HS256"
security = HTTPBearer()

app = FastAPI()
api_router = APIRouter(prefix="/api")

# --- Models ---
class RegisterInput(BaseModel):
    name: str
    email: str
    password: str

class LoginInput(BaseModel):
    email: str
    password: str

class OnboardingInput(BaseModel):
    goal: str
    weight: float
    height: float
    goal_weight: float
    age: int
    gender: str
    activity_level: str
    food_preferences: List[str] = []

class WaterLogInput(BaseModel):
    amount_ml: int

class WeightLogInput(BaseModel):
    weight: float

class MoodLogInput(BaseModel):
    mood: int
    note: Optional[str] = None

class MealConfirmInput(BaseModel):
    meal_id: str
    status: str  # "eaten" | "skipped" | "alternative"
    skip_reason: Optional[str] = None

class ChatMessageInput(BaseModel):
    expert_type: str  # "dietitian" | "trainer" | "psychologist" | "ai"
    message: str

class WorkoutCompleteInput(BaseModel):
    workout_id: str
    duration_min: int
    calories_burned: int
    rating: Optional[int] = None

# --- Helpers ---
def create_token(user_id: str, email: str):
    payload = {
        "user_id": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(days=30)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"id": payload["user_id"]}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="İstifadəçi tapılmadı")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token vaxtı keçib")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Etibarsız token")

def today_str():
    return datetime.now(timezone.utc).strftime("%Y-%m-%d")

# --- Auth ---
@api_router.post("/auth/register")
async def register(input: RegisterInput):
    existing = await db.users.find_one({"email": input.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Bu e-poçt artıq qeydiyyatdan keçib")
    hashed = bcrypt.hashpw(input.password.encode(), bcrypt.gensalt()).decode()
    user_id = str(uuid.uuid4())
    user = {
        "id": user_id,
        "name": input.name,
        "email": input.email,
        "password": hashed,
        "onboarding_complete": False,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "subscription": "free",
        "xp": 0,
        "level": "Toxum",
        "streak_days": 0,
        "profile_image": None,
    }
    await db.users.insert_one(user)
    token = create_token(user_id, input.email)
    return {"token": token, "user": {k: v for k, v in user.items() if k not in ["password", "_id"]}}

@api_router.post("/auth/login")
async def login(input: LoginInput):
    user = await db.users.find_one({"email": input.email})
    if not user:
        raise HTTPException(status_code=401, detail="E-poçt və ya şifrə yanlışdır")
    if not bcrypt.checkpw(input.password.encode(), user["password"].encode()):
        raise HTTPException(status_code=401, detail="E-poçt və ya şifrə yanlışdır")
    token = create_token(user["id"], user["email"])
    return {"token": token, "user": {k: v for k, v in user.items() if k not in ["password", "_id"]}}

# --- User ---
@api_router.get("/user/profile")
async def get_profile(user=Depends(get_current_user)):
    return {k: v for k, v in user.items() if k != "password"}

@api_router.put("/user/profile")
async def update_profile(data: dict, user=Depends(get_current_user)):
    safe_fields = ["name", "profile_image", "subscription"]
    update = {k: v for k, v in data.items() if k in safe_fields}
    if update:
        await db.users.update_one({"id": user["id"]}, {"$set": update})
    updated = await db.users.find_one({"id": user["id"]}, {"_id": 0, "password": 0})
    return updated

@api_router.post("/user/onboarding")
async def save_onboarding(input: OnboardingInput, user=Depends(get_current_user)):
    # Calculate BMI, BMR, TDEE, daily calories
    bmi = input.weight / ((input.height / 100) ** 2)
    if input.gender == "male":
        bmr = 10 * input.weight + 6.25 * input.height - 5 * input.age + 5
    else:
        bmr = 10 * input.weight + 6.25 * input.height - 5 * input.age - 161

    activity_multipliers = {
        "sedentary": 1.2, "light": 1.375, "moderate": 1.55, "active": 1.725, "athlete": 1.9
    }
    tdee = bmr * activity_multipliers.get(input.activity_level, 1.55)

    if input.goal == "lose":
        daily_calories = int(tdee - 500)
    elif input.goal == "gain":
        daily_calories = int(tdee + 300)
    else:
        daily_calories = int(tdee)

    protein_pct, carb_pct, fat_pct = 30, 45, 25
    protein_g = int((daily_calories * protein_pct / 100) / 4)
    carb_g = int((daily_calories * carb_pct / 100) / 4)
    fat_g = int((daily_calories * fat_pct / 100) / 9)

    weeks_estimate = max(4, int(abs(input.weight - input.goal_weight) / 0.5))

    onboarding_data = {
        "goal": input.goal,
        "weight": input.weight,
        "height": input.height,
        "goal_weight": input.goal_weight,
        "age": input.age,
        "gender": input.gender,
        "activity_level": input.activity_level,
        "food_preferences": input.food_preferences,
        "bmi": round(bmi, 1),
        "bmr": int(bmr),
        "tdee": int(tdee),
        "daily_calories": daily_calories,
        "protein_g": protein_g,
        "carb_g": carb_g,
        "fat_g": fat_g,
        "protein_pct": protein_pct,
        "carb_pct": carb_pct,
        "fat_pct": fat_pct,
        "weeks_estimate": weeks_estimate,
    }

    await db.users.update_one({"id": user["id"]}, {"$set": {
        "onboarding_complete": True,
        "onboarding": onboarding_data,
        "start_weight": input.weight,
        "current_weight": input.weight,
        "goal_weight": input.goal_weight,
    }})

    # Seed today's meals
    await seed_daily_meals(user["id"], daily_calories, protein_g, carb_g, fat_g)
    # Seed weekly workout plan
    await seed_workout_plan(user["id"])

    return {**onboarding_data, "dietitian": {
        "name": "Dr. Aytən Musayeva",
        "specialty": "Klinik Diyetoloq, PhD",
        "image": None
    }}

# --- Daily Tracking ---
@api_router.get("/daily/today")
async def get_today(user=Depends(get_current_user)):
    date = today_str()
    daily = await db.daily_logs.find_one({"user_id": user["id"], "date": date}, {"_id": 0})
    if not daily:
        onboarding = user.get("onboarding", {})
        daily = {
            "user_id": user["id"],
            "date": date,
            "water_ml": 0,
            "water_glasses": 0,
            "steps": 6240,
            "weight": user.get("current_weight", 70),
            "weight_logged": False,
            "mood": None,
            "mood_note": None,
            "calories_consumed": 0,
            "calories_target": onboarding.get("daily_calories", 2000),
            "protein_consumed": 0,
            "protein_target": onboarding.get("protein_g", 120),
            "carb_consumed": 0,
            "carb_target": onboarding.get("carb_g", 200),
            "fat_consumed": 0,
            "fat_target": onboarding.get("fat_g", 55),
            "meals_confirmed": 0,
            "workouts_done": 0,
            "transformation_score": 35,
            "streak_days": user.get("streak_days", 0),
            "sleep_hours": 6.75,
            "sleep_quality": 72,
        }
        insert_doc = {k: v for k, v in daily.items()}
        await db.daily_logs.insert_one(insert_doc)
    return daily

@api_router.post("/daily/water")
async def log_water(input: WaterLogInput, user=Depends(get_current_user)):
    date = today_str()
    glasses = input.amount_ml / 250
    await db.daily_logs.update_one(
        {"user_id": user["id"], "date": date},
        {"$inc": {"water_ml": input.amount_ml, "water_glasses": glasses}},
        upsert=True
    )
    daily = await db.daily_logs.find_one({"user_id": user["id"], "date": date}, {"_id": 0})
    return daily

@api_router.post("/daily/weight")
async def log_weight(input: WeightLogInput, user=Depends(get_current_user)):
    date = today_str()
    await db.daily_logs.update_one(
        {"user_id": user["id"], "date": date},
        {"$set": {"weight": input.weight, "weight_logged": True}},
        upsert=True
    )
    await db.users.update_one({"id": user["id"]}, {"$set": {"current_weight": input.weight}})
    await db.weight_history.insert_one({
        "user_id": user["id"], "date": date, "weight": input.weight
    })
    return {"success": True, "weight": input.weight}

@api_router.post("/daily/mood")
async def log_mood(input: MoodLogInput, user=Depends(get_current_user)):
    date = today_str()
    await db.daily_logs.update_one(
        {"user_id": user["id"], "date": date},
        {"$set": {"mood": input.mood, "mood_note": input.note}},
        upsert=True
    )
    return {"success": True}

@api_router.get("/daily/weight-history")
async def get_weight_history(user=Depends(get_current_user)):
    history = await db.weight_history.find({"user_id": user["id"]}, {"_id": 0}).sort("date", -1).to_list(90)
    return history

# --- Meals ---
async def seed_daily_meals(user_id: str, daily_cal: int, protein: int, carb: int, fat: int):
    date = today_str()
    existing = await db.meals.find_one({"user_id": user_id, "date": date})
    if existing:
        return
    breakfast_cal = int(daily_cal * 0.3)
    lunch_cal = int(daily_cal * 0.4)
    dinner_cal = int(daily_cal * 0.3)

    meals = [
        {
            "id": str(uuid.uuid4()), "user_id": user_id, "date": date,
            "type": "breakfast", "time": "08:00-10:00",
            "name": "Yulaf sütlacı, çiyələk və bal ilə",
            "calories": breakfast_cal, "protein": int(protein*0.25), "carbs": int(carb*0.35), "fat": int(fat*0.2),
            "status": "pending", "delivery_status": "preparing",
            "ingredients": ["Yulaf yarması — 80q", "Süd — 200ml", "Çiyələk — 100q", "Bal — 15ml", "Chia toxumu — 10q"],
            "allergens": ["Süd məhsulu var", "Qluten var"],
            "image": "https://images.pexels.com/photos/4736807/pexels-photo-4736807.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
        },
        {
            "id": str(uuid.uuid4()), "user_id": user_id, "date": date,
            "type": "lunch", "time": "12:00-14:00",
            "name": "Toyuq döşü quinoa və göyərti salatı ilə",
            "calories": lunch_cal, "protein": int(protein*0.45), "carbs": int(carb*0.35), "fat": int(fat*0.35),
            "status": "pending", "delivery_status": "pending",
            "ingredients": ["Toyuq döşü — 180q", "Quinoa — 100q", "Salat yarpağı — 50q", "Pomidor — 80q", "Zeytun yağı — 15ml"],
            "allergens": [],
            "image": "https://images.pexels.com/photos/2741448/pexels-photo-2741448.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
        },
        {
            "id": str(uuid.uuid4()), "user_id": user_id, "date": date,
            "type": "dinner", "time": "18:00-20:00",
            "name": "Qızardılmış somon filesi və buxarlanmış tərəvəzlər",
            "calories": dinner_cal, "protein": int(protein*0.3), "carbs": int(carb*0.3), "fat": int(fat*0.45),
            "status": "pending", "delivery_status": "pending",
            "ingredients": ["Somon filesi — 200q", "Brokoli — 100q", "Havuc — 80q", "Zeytun yağı — 10ml", "Limon — 1 dilim"],
            "allergens": ["Dəniz məhsulu var"],
            "image": "https://images.pexels.com/photos/3763847/pexels-photo-3763847.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
        }
    ]
    await db.meals.insert_many(meals)

@api_router.get("/meals/today")
async def get_today_meals(user=Depends(get_current_user)):
    date = today_str()
    meals = await db.meals.find({"user_id": user["id"], "date": date}, {"_id": 0}).to_list(10)
    if not meals:
        onboarding = user.get("onboarding", {})
        await seed_daily_meals(user["id"], onboarding.get("daily_calories", 2000),
                               onboarding.get("protein_g", 120), onboarding.get("carb_g", 200), onboarding.get("fat_g", 55))
        meals = await db.meals.find({"user_id": user["id"], "date": date}, {"_id": 0}).to_list(10)
    return meals

@api_router.post("/meals/confirm")
async def confirm_meal(input: MealConfirmInput, user=Depends(get_current_user)):
    meal = await db.meals.find_one({"id": input.meal_id, "user_id": user["id"]})
    if not meal:
        raise HTTPException(status_code=404, detail="Yemək tapılmadı")
    await db.meals.update_one({"id": input.meal_id}, {"$set": {"status": input.status, "skip_reason": input.skip_reason}})
    if input.status == "eaten":
        date = today_str()
        await db.daily_logs.update_one(
            {"user_id": user["id"], "date": date},
            {"$inc": {
                "calories_consumed": meal.get("calories", 0),
                "protein_consumed": meal.get("protein", 0),
                "carb_consumed": meal.get("carbs", 0),
                "fat_consumed": meal.get("fat", 0),
                "meals_confirmed": 1
            }},
            upsert=True
        )
    return {"success": True}

# --- Fitness ---
async def seed_workout_plan(user_id: str):
    existing = await db.workouts.find_one({"user_id": user_id})
    if existing:
        return
    days = ["Bazar ertəsi", "Çərşənbə axşamı", "Çərşənbə", "Cümə axşamı", "Cümə", "Şənbə", "Bazar"]
    plan = [
        {"day": days[0], "type": "strength", "title": "Yuxarı bədən gücü", "duration": 45, "difficulty": "Orta",
         "muscles": ["Sinə", "Çiyin", "Triceps"], "equipment": ["Hantl", "Çəkik dəzgahı"], "calories_est": 310,
         "exercises": [
             {"name": "Sinə basması", "sets": 4, "reps": "12,10,8,8", "weight": 15, "rest": 90},
             {"name": "Çiyin basması", "sets": 3, "reps": "12,10,10", "weight": 10, "rest": 60},
             {"name": "Triceps dartması", "sets": 3, "reps": "12,12,10", "weight": 8, "rest": 60},
         ]},
        {"day": days[1], "type": "cardio", "title": "Kardio + HIIT", "duration": 30, "difficulty": "Yüksək",
         "muscles": ["Tam bədən"], "equipment": [], "calories_est": 280,
         "exercises": [
             {"name": "Qaçış", "sets": 1, "reps": "15 dəq", "weight": 0, "rest": 0},
             {"name": "Burpi", "sets": 4, "reps": "10,10,8,8", "weight": 0, "rest": 45},
         ]},
        {"day": days[2], "type": "strength", "title": "Aşağı bədən gücü", "duration": 50, "difficulty": "Orta",
         "muscles": ["Quadriceps", "Hamstring", "Baldır"], "equipment": ["Ştanq", "Hantl"], "calories_est": 350,
         "exercises": [
             {"name": "Squat", "sets": 4, "reps": "12,10,8,8", "weight": 40, "rest": 90},
             {"name": "Deadlift", "sets": 4, "reps": "10,8,8,6", "weight": 50, "rest": 120},
         ]},
        {"day": days[3], "type": "rest", "title": "Bərpa günü", "duration": 20, "difficulty": "Yüngül",
         "muscles": [], "equipment": [], "calories_est": 80, "exercises": []},
        {"day": days[4], "type": "strength", "title": "Arxa + Biceps", "duration": 45, "difficulty": "Orta",
         "muscles": ["Arxa", "Biceps", "Ön qol"], "equipment": ["Hantl", "Çəkic"], "calories_est": 300,
         "exercises": [
             {"name": "Zolaq çəkmə", "sets": 4, "reps": "8,8,6,6", "weight": 0, "rest": 90},
             {"name": "Biceps qıvrılması", "sets": 3, "reps": "12,10,10", "weight": 12, "rest": 60},
         ]},
        {"day": days[5], "type": "cardio", "title": "Açıq havada qaçış", "duration": 40, "difficulty": "Orta",
         "muscles": ["Tam bədən"], "equipment": [], "calories_est": 320, "exercises": []},
        {"day": days[6], "type": "rest", "title": "Tam istirahət", "duration": 0, "difficulty": "Yox",
         "muscles": [], "equipment": [], "calories_est": 0, "exercises": []},
    ]
    for i, p in enumerate(plan):
        p["id"] = str(uuid.uuid4())
        p["user_id"] = user_id
        p["day_index"] = i
        p["completed"] = False
    await db.workouts.insert_many(plan)

@api_router.get("/fitness/plan")
async def get_fitness_plan(user=Depends(get_current_user)):
    workouts = await db.workouts.find({"user_id": user["id"]}, {"_id": 0}).sort("day_index", 1).to_list(7)
    if not workouts:
        await seed_workout_plan(user["id"])
        workouts = await db.workouts.find({"user_id": user["id"]}, {"_id": 0}).sort("day_index", 1).to_list(7)
    return workouts

@api_router.post("/fitness/workout/complete")
async def complete_workout(input: WorkoutCompleteInput, user=Depends(get_current_user)):
    await db.workouts.update_one(
        {"id": input.workout_id, "user_id": user["id"]},
        {"$set": {"completed": True, "duration_actual": input.duration_min, "calories_actual": input.calories_burned, "rating": input.rating}}
    )
    date = today_str()
    await db.daily_logs.update_one(
        {"user_id": user["id"], "date": date},
        {"$inc": {"workouts_done": 1}},
        upsert=True
    )
    return {"success": True}

# --- Chat ---
@api_router.get("/chat/messages/{expert_type}")
async def get_messages(expert_type: str, user=Depends(get_current_user)):
    messages = await db.chat_messages.find(
        {"user_id": user["id"], "expert_type": expert_type}, {"_id": 0}
    ).sort("timestamp", 1).to_list(100)
    if not messages:
        welcome_msgs = {
            "dietitian": "Salam! Mən Dr. Aytən Musayeva, sizin diyetoloqunuzam. Qidalanma planınız haqqında hər hansı sualınız varsa, mənə yazmaqdan çəkinməyin.",
            "trainer": "Salam! Mən Orxan, fitness trenerinizəm. Məşq proqramınız hazırdır, birlikdə güclü olacağıq!",
            "psychologist": "Salam! Mən Leyla, psixoloqunuzam. Transformasiya yolculuğunuzda mən yanınızdayam. Özünüzü necə hiss etdiyinizi paylaşmaqdan çəkinməyin.",
            "ai": "Salam! Mən Velldiet AI köməkçisiyəm. 7/24 suallarınıza cavab verməyə hazıram. Qidalanma, fitness, sağlamlıq — hər mövzuda soruşa bilərsiniz."
        }
        if expert_type in welcome_msgs:
            msg = {
                "id": str(uuid.uuid4()),
                "user_id": user["id"],
                "expert_type": expert_type,
                "sender": "expert",
                "text": welcome_msgs[expert_type],
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "read": False
            }
            await db.chat_messages.insert_one(msg)
            messages = [msg]
    return [{k: v for k, v in m.items() if k != "_id"} for m in messages]

@api_router.post("/chat/messages")
async def send_message(input: ChatMessageInput, user=Depends(get_current_user)):
    user_msg = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "expert_type": input.expert_type,
        "sender": "user",
        "text": input.message,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "read": True
    }
    await db.chat_messages.insert_one(user_msg)

    if input.expert_type == "ai":
        try:
            from emergentintegrations.llm.chat import LlmChat, UserMessage
            api_key = os.environ.get("EMERGENT_LLM_KEY", "")
            onboarding = user.get("onboarding", {})
            system_msg = f"""Sən Velldiet AI sağlamlıq köməkçisisən. Azərbaycan dilində cavab ver. 
İstifadəçi məlumatları: Çəki: {onboarding.get('weight', 'N/A')} kq, Boy: {onboarding.get('height', 'N/A')} sm, 
Hədəf: {onboarding.get('goal', 'N/A')}, Gündəlik kalori: {onboarding.get('daily_calories', 'N/A')} kkal.
Qısa, faydalı və motivasiyaedici cavablar ver. Tibbi diaqnoz qoyma."""

            chat = LlmChat(api_key=api_key, session_id=f"velldiet-{user['id']}-ai", system_message=system_msg)
            chat.with_model("openai", "gpt-5.2")
            response_text = await chat.send_message(UserMessage(text=input.message))
        except Exception as e:
            logging.error(f"AI chat error: {e}")
            response_text = "Hal-hazırda cavab verə bilmirəm. Zəhmət olmasa bir az sonra yenidən cəhd edin."
    else:
        expert_responses = {
            "dietitian": "Mesajınız üçün təşəkkür edirəm. Planınızı nəzərdən keçirdim və tezliklə ətraflı cavab verəcəyəm.",
            "trainer": "Yaxşı sual! Məşq proqramınıza baxıb ən yaxşı tövsiyəni verəcəyəm.",
            "psychologist": "Paylaşdığınız üçün təşəkkür edirəm. Bu barədə biraz düşünüb sizə geri dönəcəyəm.",
        }
        response_text = expert_responses.get(input.expert_type, "Mesajınız alındı.")

    expert_msg = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "expert_type": input.expert_type,
        "sender": "expert",
        "text": response_text,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "read": False
    }
    await db.chat_messages.insert_one(expert_msg)
    return {"user_message": {k: v for k, v in user_msg.items() if k != "_id"},
            "expert_message": {k: v for k, v in expert_msg.items() if k != "_id"}}

# --- Feed ---
@api_router.get("/feed")
async def get_feed(user=Depends(get_current_user)):
    feed = await db.feed_items.find({}, {"_id": 0}).sort("created_at", -1).to_list(20)
    if not feed:
        await seed_feed()
        feed = await db.feed_items.find({}, {"_id": 0}).sort("created_at", -1).to_list(20)
    return feed

async def seed_feed():
    items = [
        {"id": str(uuid.uuid4()), "type": "announcement", "title": "Yeni yaz menyusu hazırdır!",
         "text": "Mövsümi meyvə və tərəvəzlərdən hazırlanmış 14 yeni resept əlavə olundu.", "author": "Velldiet Komandası",
         "bg_color": "#C5E84D", "likes": 234, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "type": "health_tip", "title": "Səhər yeməyini atlamamağın 5 səbəbi",
         "text": "Yuxu dövründə bədəniniz 8 saatdan çox aclıq keçirir. Səhər yeməyini atlayanda kortizol hormonu yüksəlir.",
         "author": "Dr. Aytən Musayeva", "bg_color": "#F0FDF4", "likes": 189, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "type": "recipe", "title": "Bu həftənin resepti: Quinoa salatı",
         "text": "380 kkal · 28q zülal · 15 dəqiqə hazırlanır. Sağlam və dadlı!", "author": "Velldiet Mətbəx",
         "bg_color": "#FFF7ED", "likes": 156, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "type": "success_story", "title": "Nigarın hekayəsi: 3 ayda 12 kq",
         "text": "Dietoloq, psixoloq və fitness treneri dəstəyi ilə artıq hər gün özünü güclü hiss edir.",
         "author": "Velldiet İcması", "bg_color": "#F0F9FF", "likes": 312, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "type": "challenge", "title": "Bu həftənin çağırışı: 7 gün su hədəfinə çat",
         "text": "2.847 üzv bu çağırışda iştirak edir. Siz də qoşulun!", "author": "Velldiet",
         "bg_color": "#ECFDF5", "likes": 445, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "type": "motivation", "title": "Günortanız xeyir!",
         "text": "Bu gün həftənin 4-cü günüdür. Son 3 günü mükəmməl keçirdiniz. Axşam yeməyinizi yeyib bu günü tamamlayın!",
         "author": "Velldiet AI", "bg_color": "#FEF3C7", "likes": 98, "created_at": datetime.now(timezone.utc).isoformat()},
    ]
    await db.feed_items.insert_many(items)

@api_router.post("/feed/{item_id}/like")
async def like_feed(item_id: str, user=Depends(get_current_user)):
    await db.feed_items.update_one({"id": item_id}, {"$inc": {"likes": 1}})
    return {"success": True}

# --- Experts ---
@api_router.get("/experts")
async def get_experts(user=Depends(get_current_user)):
    return [
        {"id": "dietitian", "name": "Dr. Aytən Musayeva", "title": "Klinik Diyetoloq, PhD",
         "specialty": "Zülal metabolizması, idmançı dietologiyası", "online": True, "unread": 0},
        {"id": "trainer", "name": "Orxan Həsənov", "title": "Fitness Treneri, NSCA",
         "specialty": "Güc məşqləri, bədən kompozisiyası", "online": True, "unread": 0},
        {"id": "psychologist", "name": "Leyla Əliyeva", "title": "Klinik Psixoloq, MA",
         "specialty": "Davranış dəyişikliyi, stress idarəetməsi", "online": False, "unread": 0},
    ]

# Root
@api_router.get("/")
async def root():
    return {"message": "Velldiet API", "version": "1.0"}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
