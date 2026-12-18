import * as React from "react";
import { WebPartContext } from "@microsoft/sp-webpart-base";
import styles from "./MeetOurTeam.module.scss";
import { teamMembersService, ITeamMember } from "../../services/TeamMembersService";
import { isPnPjsInitialized } from "../../services/pnpjsConfig";

export interface IMeetOurTeamProps {
  isDarkTheme?: boolean;
  hasTeamsContext?: boolean;
  userDisplayName?: string;
  context?: WebPartContext;
  maxHeight?: string;
  showSearch?: boolean;
}

const PersonIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
);

const SearchIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);

const splitContacts = (value: string): string[] => {
  const parts = value.split(/[;,]/);
  const contacts: string[] = [];
  for (let i = 0; i < parts.length; i++) {
    const trimmed = parts[i].replace(/^\s+|\s+$/g, "");
    if (trimmed) {
      contacts.push(trimmed);
    }
  }
  return contacts;
};

const LeaderAvatar: React.FC<{ name: string; url?: string }> = ({ name, url }) => {
  const [failed, setFailed] = React.useState(false);

  if (url && !failed) {
    return (
      <img
        src={url}
        alt=""
        onError={() => setFailed(true)}
      />
    );
  }

  const initial = name && name !== "Unknown" && name !== "No Name" ? name.charAt(0).toUpperCase() : "";
  if (initial) {
    return <span className={styles.avatarInitial}>{initial}</span>;
  }

  return <PersonIcon />;
};

export const MeetOurTeam: React.FC<IMeetOurTeamProps> = (props) => {
  const { showSearch = true } = props;

  const [members, setMembers] = React.useState<ITeamMember[]>([]);
  const [query, setQuery] = React.useState("");
  const [isLoading, setIsLoading] = React.useState<boolean>(true);

  React.useEffect(() => {
    const loadMembers = async (): Promise<void> => {
      try {
        let retries = 0;
        while (!isPnPjsInitialized() && retries < 10) {
          await new Promise(resolve => setTimeout(resolve, 500));
          retries++;
        }
        const data = await teamMembersService.getTeamMembers(props.context);
        setMembers(data);
      } catch (error) {
        console.warn("[MeetOurTeam] Error loading members:", error);
      } finally {
        setIsLoading(false);
      }
    };
    loadMembers().catch((): void => undefined);
  }, [props.context]);

  const normalizedQuery = query.toLowerCase();
  const filtered = members.filter((member: ITeamMember) => {
    if (!normalizedQuery) {
      return true;
    }
    const haystack = [
      member.name,
      member.role,
      member.email || "",
      member.phone || "",
      member.department || ""
    ].join(" ").toLowerCase();
    return haystack.indexOf(normalizedQuery) !== -1;
  });

  return (
    <section className={styles.section} aria-labelledby="meet-our-leaders-title">
      <div className={styles.header}>
        <div className={styles.titleRow}>
          <h2 id="meet-our-leaders-title" className={styles.title}>Meet Our Leaders</h2>
          <span className={styles.titleRule} aria-hidden="true" />
        </div>

        {showSearch && (
          <div className={styles.searchWrapper}>
            <SearchIcon />
            <input
              type="text"
              className={styles.search}
              placeholder="Search"
              value={query}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setQuery(e.target.value)}
              aria-label="Search leaders"
            />
          </div>
        )}
      </div>

      {isLoading ? (
        <div className={styles.loadingState}>Loading leaders...</div>
      ) : filtered.length === 0 ? (
        <div className={styles.emptyState}>
          {query ? "No leaders found matching your search." : "No leaders available."}
        </div>
      ) : (
        <div className={styles.grid}>
          {filtered.map((member: ITeamMember) => {
            const displayName = member.name && member.name !== "Unknown" ? member.name : "No Name";
            const role = member.role && member.role !== "No Role" ? member.role : "";
            const emails = splitContacts(member.email || "");
            const phones = splitContacts(member.phone || "");
            const photoUrl = member.thumbnailUrl || member.profileImageUrl;

            return (
              <article key={member.id} className={styles.reachCard}>
                <div className={styles.iconBubble}>
                  <LeaderAvatar name={displayName} url={photoUrl} />
                </div>
                <div className={styles.cardBody}>
                  <h3 className={styles.memberName}>{displayName}</h3>
                  {role ? <p className={styles.memberRole}>{role}</p> : null}
                  {member.department ? <p className={styles.memberDepartment}>{member.department}</p> : null}
                  {emails.length > 0 && (
                    <p className={styles.contactLine}>
                      {emails.map((address: string, index: number) => (
                        <React.Fragment key={address}>
                          {index > 0 ? <span className={styles.contactSeparator}>, </span> : null}
                          <a className={styles.memberEmail} href={"mailto:" + address}>{address}</a>
                        </React.Fragment>
                      ))}
                    </p>
                  )}
                  {phones.length > 0 && (
                    <p className={styles.contactLine}>
                      {phones.map((number: string, index: number) => (
                        <React.Fragment key={number}>
                          {index > 0 ? <span className={styles.contactSeparator}>, </span> : null}
                          <a className={styles.memberPhone} href={"tel:" + number.replace(/\s/g, "")}>{number}</a>
                        </React.Fragment>
                      ))}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default MeetOurTeam;
