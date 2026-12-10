-- Aviso de seguridad en el proyecto compartido (recoveryOs): estas tablas de `public`
-- estaban expuestas a la clave anon sin RLS. Se activa RLS sin políticas: solo el rol
-- `postgres` (que usa recoveryOs, con BYPASSRLS) sigue accediendo.
ALTER TABLE "public"."User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."Session" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."Account" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."Verification" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."WeightEntry" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."Injury" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."InjuryLog" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."SleepEntry" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."NutritionLog" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."Activity" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."WeeklySummary" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."Goal" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."Program" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."WeekPlanDay" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."WeekTemplateDay" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."StravaToken" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."OAuthState" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."PushSubscription" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."Notification" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."DailyHealthMetric" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."NutritionGoal" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."CorosOAuthClient" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."CorosOAuthState" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."CorosToken" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."UserPlanSettings" ENABLE ROW LEVEL SECURITY;
