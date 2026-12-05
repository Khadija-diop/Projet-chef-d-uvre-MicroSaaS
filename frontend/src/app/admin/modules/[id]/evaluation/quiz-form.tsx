"use client";

import { type FormEvent, useState } from "react";

import { type AdminQuiz, saveAdminQuiz } from "@/lib/api";
import { errorMessage } from "@/lib/error-message";
import { announce } from "@/lib/announce";

import { CloseIcon, PlusIcon } from "../../../../parcours/icons";
import parcoursStyles from "../../../../parcours/parcours.module.css";
import styles from "../../../admin.module.css";

// Memes bornes que backend/src/schemas/evaluation.schema.ts
const MAX_QUESTIONS = 20;
const MIN_CHOICES = 2;
const MAX_CHOICES = 6;

type DraftChoice = { key: string; label: string; isCorrect: boolean };
type DraftQuestion = { key: string; prompt: string; choices: DraftChoice[] };

// Cles React stables pour des lignes ajoutees/retirees avant d'avoir un identifiant en base.
let lastKey = 0;
const newKey = () => `draft-${++lastKey}`;

function emptyQuestion(): DraftQuestion {
  return {
    key: newKey(),
    prompt: "",
    choices: [
      { key: newKey(), label: "", isCorrect: true },
      { key: newKey(), label: "", isCorrect: false },
    ],
  };
}

function toDraft(quiz: AdminQuiz | null): DraftQuestion[] {
  if (!quiz || quiz.questions.length === 0) {
    return [emptyQuestion()];
  }
  return quiz.questions.map((question) => ({
    key: question.id,
    prompt: question.prompt,
    choices: question.choices.map((choice) => ({ key: choice.id, label: choice.label, isCorrect: choice.isCorrect })),
  }));
}

type QuizFormProps = {
  moduleId: string;
  initial: AdminQuiz | null;
};

/**
 * Le quiz s'edite et s'enregistre en entier. Un bouton radio par question designe la
 * bonne reponse : la regle "exactement une bonne reponse" est garantie des la saisie.
 */
export function QuizForm({ moduleId, initial }: QuizFormProps) {
  const [questions, setQuestions] = useState<DraftQuestion[]>(() => toDraft(initial));
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function updateQuestion(questionKey: string, update: (question: DraftQuestion) => DraftQuestion) {
    setSaved(false);
    setQuestions((current) => current.map((question) => (question.key === questionKey ? update(question) : question)));
  }

  function removeQuestion(questionKey: string) {
    setSaved(false);
    setQuestions((current) => current.filter((question) => question.key !== questionKey));
  }

  function addQuestion() {
    setSaved(false);
    setQuestions((current) => [...current, emptyQuestion()]);
  }

  function setChoiceLabel(questionKey: string, choiceKey: string, label: string) {
    updateQuestion(questionKey, (question) => ({
      ...question,
      choices: question.choices.map((choice) => (choice.key === choiceKey ? { ...choice, label } : choice)),
    }));
  }

  function markCorrect(questionKey: string, choiceKey: string) {
    updateQuestion(questionKey, (question) => ({
      ...question,
      choices: question.choices.map((choice) => ({ ...choice, isCorrect: choice.key === choiceKey })),
    }));
  }

  function addChoice(questionKey: string) {
    updateQuestion(questionKey, (question) => ({
      ...question,
      choices: [...question.choices, { key: newKey(), label: "", isCorrect: false }],
    }));
  }

  function removeChoice(questionKey: string, choiceKey: string) {
    updateQuestion(questionKey, (question) => {
      const choices = question.choices.filter((choice) => choice.key !== choiceKey);
      // Si on retire la bonne reponse, la premiere restante le devient : il en faut toujours une.
      if (!choices.some((choice) => choice.isCorrect)) {
        choices[0] = { ...choices[0], isCorrect: true };
      }
      return { ...question, choices };
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaved(false);
    setIsSubmitting(true);

    try {
      const quiz = await saveAdminQuiz(moduleId, {
        questions: questions.map((question) => ({
          prompt: question.prompt,
          choices: question.choices.map(({ label, isCorrect }) => ({ label, isCorrect })),
        })),
      });
      setQuestions(toDraft(quiz));
      setSaved(true);
      announce(`Quiz enregistré : ${quiz.questions.length} question${quiz.questions.length > 1 ? "s" : ""}.`);
    } catch (caughtError) {
      setError(
        errorMessage(caughtError, "L'enregistrement a échoué."),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className={styles.card} aria-labelledby="quiz-title">
      <h2 id="quiz-title">Quiz d&apos;auto-évaluation</h2>
      <p className={styles.lede}>
        {initial
          ? "Le quiz est enregistré en entier. Les tentatives déjà passées sont conservées avec leur score."
          : "Ce module n'a pas encore de quiz."}
      </p>

      <form onSubmit={handleSubmit}>
        {error && (
          <p className={styles.formError} role="alert">
            {error}
          </p>
        )}

        {questions.map((question, questionIndex) => {
          const number = questionIndex + 1;
          return (
            <fieldset key={question.key} className={styles.questionFieldset}>
              <legend>Question {number}</legend>

              <div className={styles.field}>
                <label htmlFor={`question-${question.key}`}>Intitulé de la question {number} *</label>
                <textarea
                  id={`question-${question.key}`}
                  rows={2}
                  value={question.prompt}
                  onChange={(event) => updateQuestion(question.key, (current) => ({ ...current, prompt: event.target.value }))}
                  maxLength={500}
                  required
                />
              </div>

              <p className={styles.fieldHint}>Cochez la bonne réponse.</p>
              <ul className={styles.choiceList}>
                {question.choices.map((choice, choiceIndex) => {
                  const choiceNumber = choiceIndex + 1;
                  return (
                    <li key={choice.key} className={styles.choiceRow}>
                      {/* Le label elargit la zone cliquable du radio a 40x40px. */}
                      <label className={styles.radioHit}>
                        <input
                          type="radio"
                          name={`correct-${question.key}`}
                          checked={choice.isCorrect}
                          onChange={() => markCorrect(question.key, choice.key)}
                          aria-label={`Choix ${choiceNumber} de la question ${number} : bonne réponse`}
                        />
                      </label>
                      {/* textarea qui grandit avec le texte : un choix long reste lisible sur mobile. */}
                      <textarea
                        rows={1}
                        className={styles.choiceInput}
                        value={choice.label}
                        onChange={(event) => setChoiceLabel(question.key, choice.key, event.target.value)}
                        maxLength={300}
                        aria-label={`Choix ${choiceNumber} de la question ${number}`}
                        required
                      />
                      <button
                        type="button"
                        className={styles.btnGhost}
                        onClick={() => removeChoice(question.key, choice.key)}
                        disabled={question.choices.length <= MIN_CHOICES}
                        aria-label={`Retirer le choix ${choiceNumber} de la question ${number}`}
                      >
                        <CloseIcon className={styles.actionIcon} />
                      </button>
                    </li>
                  );
                })}
              </ul>

              <div className={styles.rowActions}>
                <button
                  type="button"
                  className={styles.btnGhost}
                  onClick={() => addChoice(question.key)}
                  disabled={question.choices.length >= MAX_CHOICES}
                >
                  <PlusIcon className={styles.actionIcon} />
                  Ajouter un choix
                </button>
                <button
                  type="button"
                  className={styles.btnDangerGhost}
                  onClick={() => removeQuestion(question.key)}
                  disabled={questions.length <= 1}
                  aria-label={`Supprimer la question ${number}`}
                >
                  <CloseIcon className={styles.actionIcon} />
                  Supprimer la question
                </button>
              </div>
            </fieldset>
          );
        })}

        <button
          type="button"
          className={`${parcoursStyles.btnSecondary} ${styles.addQuestion}`}
          onClick={addQuestion}
          disabled={questions.length >= MAX_QUESTIONS}
        >
          <PlusIcon className={parcoursStyles.btnIcon} />
          Ajouter une question
        </button>

        {/* Barre collante : "Enregistrer" reste a portee pendant qu'on parcourt un long quiz. */}
        <div className={`${styles.formActions} ${styles.stickyActions}`}>
          <button type="submit" className={parcoursStyles.btnPrimary} disabled={isSubmitting}>
            {isSubmitting ? "Enregistrement..." : "Enregistrer le quiz"}
          </button>
          {saved && <span className={styles.savedNote}>Quiz enregistré.</span>}
        </div>
      </form>
    </section>
  );
}
