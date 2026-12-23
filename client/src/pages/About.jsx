import { Link } from "react-router-dom";
import SectionHeading from "../components/SectionHeading.jsx";
import { BRAND } from "../config/brand.js";
import { howItWorks, whyChooseUs } from "../data/demoData.js";

export default function About() {
  return (
    <section className="section">
      <div className="container-page">
        <SectionHeading
          align="left"
          eyebrow={`About ${BRAND.name}`}
          title={BRAND.tagline}
          subtitle={BRAND.vision}
        />

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <div className="card p-6">
            <h3 className="text-lg font-bold text-navy">What we are building</h3>
            <p className="mt-2 text-slate-600">
              {BRAND.name} is an EdTech and CareerTech platform for college students, including
              B.Tech, BCA, MCA, BBA and B.Com students. It brings courses, internships and fresher
              jobs together in one place. The platform is in its early stages and more features will
              arrive step by step.
            </p>
          </div>
          <div className="card p-6">
            <h3 className="text-lg font-bold text-navy">How it works</h3>
            <ol className="mt-2 list-inside list-decimal space-y-1 text-slate-600">
              {howItWorks.map((step) => (
                <li key={step.id}>{step.title}</li>
              ))}
            </ol>
          </div>
        </div>

        <h3 className="mt-12 text-xl font-bold text-navy">Our principles</h3>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2">
          {whyChooseUs.map((item) => (
            <li key={item.id} className="rounded-xl bg-white p-4 ring-1 ring-slate-200">
              <p className="font-semibold text-navy">{item.title}</p>
              <p className="mt-1 text-sm text-slate-600">{item.description}</p>
            </li>
          ))}
        </ul>

        <Link to="/courses" className="btn-primary mt-10">
          Explore Courses
        </Link>
      </div>
    </section>
  );
}