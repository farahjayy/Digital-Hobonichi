import { useJournal } from "../../hooks/useJournal";
import { useJournalStore } from "../../store/journalStore";
import { Card } from "../ui/Card";
import { AutosaveInput } from "../ui/AutosaveInput";
import { AutosaveTextArea } from "../ui/AutosaveTextArea";
import "./profile.css";

/**
 * Not an account page — no login, no registered details. Just a private
 * place to write down who you are: what you like, what you don't, and
 * everything in between.
 */
export function ProfilePage() {
  const journal = useJournal();
  const updateProfile = useJournalStore((s) => s.updateProfile);
  const profile = journal.profile;

  return (
    <>
      <h1 className="view-title">Profile</h1>
      <p className="views-hint">Not an account — just everything about you.</p>

      <Card className="profile-header-card">
        <div className="profile-identity-row">
          <div className="profile-avatar-wrap">
            <AutosaveInput
              id="profile-avatar"
              label="Avatar emoji"
              hideLabel
              placeholder="🙂"
              value={profile.avatar ?? ""}
              onSave={(avatar) => updateProfile({ avatar })}
            />
          </div>
          <div className="profile-identity-fields">
            <AutosaveInput
              id="profile-name"
              label="Name"
              hideLabel
              placeholder="Your name"
              value={profile.name ?? ""}
              onSave={(name) => updateProfile({ name })}
            />
            <AutosaveInput
              id="profile-pronouns"
              label="Pronouns"
              hideLabel
              placeholder="she/her, they/them…"
              value={profile.pronouns ?? ""}
              onSave={(pronouns) => updateProfile({ pronouns })}
            />
          </div>
        </div>
        <AutosaveInput
          id="profile-tagline"
          label="One-liner"
          hideLabel
          placeholder="A little tagline about you"
          value={profile.tagline ?? ""}
          onSave={(tagline) => updateProfile({ tagline })}
        />
      </Card>

      <Card title="About me">
        <AutosaveTextArea
          id="profile-about"
          label="About me"
          hideLabel
          placeholder="Whatever feels true right now — no wrong answers."
          value={profile.aboutMe ?? ""}
          onSave={(aboutMe) => updateProfile({ aboutMe })}
        />
      </Card>

      <Card title="What I like">
        <AutosaveTextArea
          id="profile-likes"
          label="What I like"
          hideLabel
          placeholder="Small joys, big loves, anything."
          value={profile.likes ?? ""}
          onSave={(likes) => updateProfile({ likes })}
        />
      </Card>

      <Card title="What I hate">
        <AutosaveTextArea
          id="profile-dislikes"
          label="What I hate"
          hideLabel
          placeholder="Pet peeves, dealbreakers, whatever."
          value={profile.dislikes ?? ""}
          onSave={(dislikes) => updateProfile({ dislikes })}
        />
      </Card>
    </>
  );
}
