import { beforeEach, describe, expect, test } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ProfilePage } from "../src/components/profile/ProfilePage";
import { useJournalStore } from "../src/store/journalStore";
import { bootFreshStore } from "./helpers";

const profile = () => useJournalStore.getState().journal!.profile;

beforeEach(bootFreshStore);

describe("ProfilePage", () => {
  test("does not read like a login/account page", () => {
    render(<ProfilePage />);
    expect(screen.getByText("Not an account — just everything about you.")).toBeInTheDocument();
    expect(screen.queryByText(/password/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/log in/i)).not.toBeInTheDocument();
  });

  test("editing name, pronouns, and avatar saves to the profile section", async () => {
    const user = userEvent.setup();
    render(<ProfilePage />);

    await user.type(screen.getByLabelText("Name"), "Farah");
    await user.type(screen.getByLabelText("Pronouns"), "she/her");
    await user.type(screen.getByLabelText("Avatar emoji"), "🐸");
    await user.tab(); // flush the last field's debounce on blur

    expect(profile().name).toBe("Farah");
    expect(profile().pronouns).toBe("she/her");
    expect(profile().avatar).toBe("🐸");
  });

  test("about me, likes, and hates are independent editable sections", async () => {
    const user = userEvent.setup();
    render(<ProfilePage />);

    await user.type(screen.getByLabelText("About me"), "I journal every night.");
    await user.type(screen.getByLabelText("What I like"), "Rain, cranberry juice");
    await user.type(screen.getByLabelText("What I hate"), "Loud chewing");
    await user.tab();

    expect(profile().aboutMe).toBe("I journal every night.");
    expect(profile().likes).toBe("Rain, cranberry juice");
    expect(profile().dislikes).toBe("Loud chewing");
  });

  test("existing profile data renders back into the fields", () => {
    useJournalStore.getState().updateProfile({ name: "Farah", tagline: "cozy chaos" });
    render(<ProfilePage />);
    expect(screen.getByLabelText("Name")).toHaveValue("Farah");
    expect(screen.getByLabelText("One-liner")).toHaveValue("cozy chaos");
  });
});
