import { ExternalLink } from "lucide-react";
import { UCI_DATASET_URL } from "../utils/constants";

const RESEARCH_QUESTIONS = [
  "How do physical activity frequency (FAF), screen-time exposure (TUE), and dietary habits (FAVC, FCVC, CAEC, CH2O, NCP) vary across the seven UCI obesity categories?",
  "How much behavioral heterogeneity exists within the same BMI-defined obesity category?",
  "How do rule-based descriptive lifestyle profiles (Higher-activity, Mixed, Lower-activity) distribute inside each weight category?",
  "How sensitive are descriptive profile classifications to configurable activity and screen-time thresholds?",
];

const OBJECTIVES = [
  "Build a reproducible analytical pipeline connected directly to the official UCI Obesity Dataset CSV.",
  "Provide an accurate BMI screening tool distinguishing adult cutoffs from under-20 pediatric percentile guidance.",
  "Operationalize a configurable rule-based lifestyle profiler without making unsubstantiated clinical claims.",
  "Enable category filtering, CSV ingestion, and live threshold sensitivity testing through a clean analytical interface.",
];

export default function AboutPage({ datasetStatus }) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 animate-fade-in">
      <div className="border-b border-slate-200 pb-6">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-teal-700">
          Academic Specification
        </p>
        <h1 className="mt-1.5 font-display text-2xl font-bold text-navy-900 sm:text-3xl">
          About the Project
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          University Research Project:{" "}
          <span className="font-semibold text-navy-900">
            &ldquo;Analyzing Lifestyle Patterns Within Different Obesity Categories&rdquo;
          </span>
        </p>
      </div>

      {/* Editorial specification rows */}
      <div className="divide-y divide-slate-200">
        <section className="grid gap-6 py-8 md:grid-cols-12">
          <div className="md:col-span-4">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              01 &bull; Overview
            </span>
            <h2 className="mt-1 font-display text-base font-bold text-navy-900">
              Project Introduction
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-slate-600 md:col-span-8">
            Obesity research frequently relies on Body Mass Index (BMI) as a primary grouping
            variable. While BMI provides a standardized anthropometric screening figure, it
            compresses complex daily behaviors into a single ratio. This project studies{" "}
            <span className="font-semibold text-navy-900">
              lifestyle variations within and across obesity categories
            </span>{" "}
            to illuminate how nutrition, hydration, physical activity, and technology usage differ
            among individuals sharing similar or distinct BMI classifications.
          </p>
        </section>

        <section className="grid gap-6 py-8 md:grid-cols-12">
          <div className="md:col-span-4">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              02 &bull; Motivation
            </span>
            <h2 className="mt-1 font-display text-base font-bold text-navy-900">
              Problem Statement
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-slate-600 md:col-span-8">
            Relying solely on BMI category labels obscures actionable behavioral diversity: two
            individuals in Overweight Level II or Obesity Class I can exhibit opposite patterns of
            weekly physical activity, vegetable intake, or screen time. Without structured
            intra-category behavioral analysis, lifestyle patterns remain oversimplified.
          </p>
        </section>

        <section className="grid gap-6 py-8 md:grid-cols-12">
          <div className="md:col-span-4">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              03 &bull; Inquiry
            </span>
            <h2 className="mt-1 font-display text-base font-bold text-navy-900">
              Research Questions
            </h2>
          </div>
          <ul className="space-y-3 text-sm leading-relaxed text-slate-700 md:col-span-8">
            {RESEARCH_QUESTIONS.map((q, i) => (
              <li key={i} className="flex gap-3">
                <span className="font-mono text-xs font-semibold text-teal-700">RQ{i + 1}</span>
                <span>{q}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="grid gap-6 py-8 md:grid-cols-12">
          <div className="md:col-span-4">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              04 &bull; Goals
            </span>
            <h2 className="mt-1 font-display text-base font-bold text-navy-900">
              Project Objectives
            </h2>
          </div>
          <ul className="space-y-3 text-sm leading-relaxed text-slate-700 md:col-span-8">
            {OBJECTIVES.map((obj, i) => (
              <li key={i} className="flex gap-3">
                <span className="font-mono text-xs font-semibold text-navy-900">0{i + 1}</span>
                <span>{obj}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="grid gap-6 py-8 md:grid-cols-12">
          <div className="md:col-span-4">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              05 &bull; Pipeline
            </span>
            <h2 className="mt-1 font-display text-base font-bold text-navy-900">Methodology</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 md:col-span-8">
            {[
              [
                "1. Ingestion & Validation",
                "Parse CSV records, validate all 17 UCI schema columns and data types, and persist to SQLite (MySQL-ready ORM).",
              ],
              [
                "2. Category Stratification",
                "Group records across the 7 NObeyesdad classes and calculate BMI alongside within-category means and standard deviations.",
              ],
              [
                "3. Rule-Based Profiling",
                "Assign descriptive Higher-activity, Mixed, or Lower-activity profiles using configurable FAF, TUE, FCVC, and FAVC rules.",
              ],
              [
                "4. Sensitivity Testing",
                "Evaluate cross-category contrasts and measure how adjusting thresholds shifts profile distributions.",
              ],
            ].map(([title, body]) => (
              <div key={title} className="rounded-md border border-slate-200 bg-white p-4">
                <h3 className="font-display text-xs font-bold text-navy-900">{title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="grid gap-6 py-8 md:grid-cols-12">
          <div className="md:col-span-4">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              06 &bull; Data Source
            </span>
            <h2 className="mt-1 font-display text-base font-bold text-navy-900">
              Dataset Information
            </h2>
            <a
              href={UCI_DATASET_URL}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-teal-600/30 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100"
            >
              UCI ML Repository (#544)
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="space-y-4 md:col-span-8">
            <div className="grid divide-y divide-slate-200 overflow-hidden rounded-md border border-slate-200 bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              <div className="p-3.5 text-xs">
                <span className="text-slate-500">Dataset Title</span>
                <p className="mt-1 font-semibold text-navy-900">
                  Estimation of Obesity Levels Based on Eating Habits and Physical Condition
                </p>
              </div>
              <div className="p-3.5 text-xs">
                <span className="text-slate-500">CSV Filename</span>
                <p className="mt-1 font-mono text-[11px] font-semibold text-navy-900 break-all">
                  ObesityDataSet_raw_and_data_sinthetic.csv
                </p>
              </div>
              <div className="p-3.5 text-xs">
                <span className="text-slate-500">Loaded Status</span>
                <p className="mt-1 font-semibold text-navy-900 tabular-nums">
                  {datasetStatus?.loaded
                    ? `${datasetStatus.row_count.toLocaleString()} records (${datasetStatus.columns?.length || 17} columns)`
                    : "Not loaded"}
                </p>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-slate-600">
              As documented by the UCI Machine Learning Repository, the dataset combines directly
              surveyed respondents from Mexico, Peru, and Colombia (23%) with SMOTE-balanced
              synthetic rows (77%), producing continuous decimal values across ordinal indicators
              such as FAF, FCVC, TUE, CH2O, and NCP. This platform preserves every CSV record
              verbatim without altering dataset values.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
