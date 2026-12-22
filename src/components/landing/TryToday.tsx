// The landing page's hero is the app's own Today, with a sample day in it.
// Ticking meals off works exactly as it does in the app, and nothing is saved.

import { useState } from "react";
import { Link } from "react-router-dom";
import { Check } from "lucide-react";

import { DayMeals } from "@/components/patient/DayMeals";
import { Button } from "@/components/ui/button";
import { ON_PHOTO } from "@/components/ui/page-header";
import { PageHero } from "@/components/ui/page-hero";
import { nextMealLine, shortTime } from "@/lib/dayCopy";
import type { MealStatus } from "@/lib/dietPlan";
import { shareOf } from "@/lib/heroFigure";

import { SAMPLE_DAY } from "./landingContent";

export function TryToday() {
  const [meals, setMeals] = useState(SAMPLE_DAY);
  const set = (id: string, status: MealStatus) => setMeals((day) => day.map((m) => (m.id === id ? { ...m, status } : m)));
  const eaten = meals.filter((m) => m.status === "eaten").length;
  const next = meals.find((m) => m.status === "pending");

  return (
    <PageHero
      size="display"
      context="Ayurvedic nutrition for pregnancy, PCOS, menopause and every day"
      title="Food that follows your body through every stage"
      photo="meadow"
      intro={
        <>
          <p className="mt-5 max-w-[46ch] text-body text-foreground-secondary sm:text-[1.0625rem] sm:leading-relaxed">
            Prakriva works out your constitution, plans five meals a day around it and your stage of life, and keeps your doctor in
            step with how each day goes.
          </p>
          <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
            <Button asChild size="lg" className="bg-night text-night-foreground hover:bg-night/90">
              <Link to="/auth/patient">Start your plan</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="border-foreground/25 bg-transparent">
              <Link to="/auth/doctor">I'm a practitioner</Link>
            </Button>
          </div>
        </>
      }
      figure={{
        value: String(eaten),
        share: shareOf(eaten, meals.length),
        label: `${eaten} of ${meals.length} meals eaten in the sample day`,
        unit: (
          <>
            of {meals.length} meals
            <br />
            eaten today
          </>
        ),
      }}
      statement={
        next
          ? `This is a sample day in the app. ${nextMealLine(next.type)} Tap a meal to tick it off.`
          : "That's the whole day logged. In the app, your doctor would see it too."
      }
      breakdown={
        <DayMeals
          meals={meals}
          nextId={next?.id}
          onPress={(meal) => set(meal.id, meal.status === "eaten" ? "pending" : "eaten")}
          pressLabel={(meal) => (meal.status === "eaten" ? "Press to mark it not eaten." : "Press to mark it eaten.")}
        />
      }
      window={
        next
          ? {
              kicker: `Up next, ${shortTime(next.time)}`,
              title: next.name,
              body: `${next.calories} kcal, ${next.protein}g protein`,
              actions: (
                <>
                  <Button className={ON_PHOTO.solid} onClick={() => set(next.id, "eaten")}>
                    <Check /> Mark as eaten
                  </Button>
                  <Button variant="outline" className={ON_PHOTO.ghost} onClick={() => set(next.id, "skipped")}>
                    Skip
                  </Button>
                </>
              ),
            }
          : {
              kicker: "That's the day",
              title: "Every meal is logged",
              actions: (
                <Button className={ON_PHOTO.solid} onClick={() => setMeals(SAMPLE_DAY)}>
                  Start the day again
                </Button>
              ),
            }
      }
    />
  );
}
