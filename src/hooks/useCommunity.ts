// The circles someone is in, the ones they could join, and the chat that's open.

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { useAuthUserId } from "@/hooks/useAuthUserId";
import { useCachedPageData } from "@/hooks/useCachedPageData";
import { cleanMessageBody, defaultDisplayName, isRecommendedFor, membershipFor, sortGroupsForPatient } from "@/lib/community";
import {
  decideRequest,
  fetchMessages,
  leaveGroup,
  loadCommunityOverview,
  requestToJoin,
  sendMessage,
  subscribeToMessages,
} from "@/services/communityService";
import type { CommunityGroup, CommunityMembership, CommunityMessage } from "@/types/community";

const problem = (title: string, error: unknown) =>
  toast.error(title, { description: error instanceof Error ? error.message : "Please try again in a moment." });

export function useCommunity() {
  const userId = useAuthUserId();
  const { data, isFirstLoad, error, refresh } = useCachedPageData(
    ["community", userId],
    () => loadCommunityOverview(userId as string),
    { enabled: !!userId },
  );

  const groups = useMemo(() => sortGroupsForPatient(data?.groups ?? [], data?.matchKeys ?? ["general"]), [data]);
  const memberships = useMemo(() => data?.memberships ?? [], [data]);
  const mine = useMemo(() => groups.filter((g) => membershipFor(memberships, g.id)?.status === "approved"), [groups, memberships]);
  const others = useMemo(() => groups.filter((g) => !mine.includes(g)), [groups, mine]);
  /** People waiting on this person's circles, never their own request. */
  const waiting = useMemo(() => (data?.pendingRequests ?? []).filter((r) => r.patientId !== userId), [data, userId]);

  const [chosen, setChosen] = useState<string | null>(null);
  const open = mine.find((g) => g.id === chosen) ?? mine[0];
  const openId = open?.id;

  const [messages, setMessages] = useState<CommunityMessage[]>([]);
  const [chatState, setChatState] = useState<"loading" | "ready" | "failed">("loading");
  const append = useCallback(
    (message: CommunityMessage) =>
      setMessages((current) => (current.some((m) => m.id === message.id) ? current : [...current, message])),
    [],
  );

  const loadChat = useCallback(async (groupId: string, isCurrent: () => boolean = () => true) => {
    setChatState("loading");
    setMessages([]);
    try {
      const loaded = await fetchMessages(groupId);
      if (!isCurrent()) return;
      setMessages(loaded);
      setChatState("ready");
    } catch (caught) {
      console.error("Error loading messages:", caught);
      if (isCurrent()) setChatState("failed");
    }
  }, []);

  useEffect(() => {
    if (!openId) return;
    let current = true;
    void loadChat(openId, () => current);
    // Live updates where realtime is enabled; the chat still works without it.
    const unsubscribe = subscribeToMessages(openId, append);
    return () => {
      current = false;
      unsubscribe();
    };
  }, [openId, loadChat, append]);

  const join = async (group: CommunityGroup, displayName: string, intro: string): Promise<boolean> => {
    if (!userId) return false;
    try {
      const membership = await requestToJoin({
        groupId: group.id,
        patientId: userId,
        displayName: displayName.trim() || defaultDisplayName(data?.accountName),
        intro,
      });
      await refresh();
      if (membership.status === "approved") {
        setChosen(group.id);
        toast.success(`You're in ${group.name}`, { description: "Say hello whenever you're ready." });
      } else {
        toast.success("Request sent", { description: `Someone in ${group.name} will let you in.` });
      }
      return true;
    } catch (caught) {
      problem("Your request didn't send", caught);
      return false;
    }
  };

  const decide = async (request: CommunityMembership, status: "approved" | "declined") => {
    try {
      await decideRequest(request.id, status);
      await refresh();
      toast.success(status === "approved" ? `${request.displayName} is in` : `${request.displayName} wasn't added`);
    } catch (caught) {
      problem("That didn't save", caught);
    }
  };

  const leave = async (group: CommunityGroup) => {
    const membership = membershipFor(memberships, group.id);
    if (!membership) return;
    try {
      await leaveGroup(membership.id);
      setChosen(null);
      await refresh();
      toast.success(`You've left ${group.name}`);
    } catch (caught) {
      problem("You're still in the circle", caught);
    }
  };

  const post = async (draft: string): Promise<boolean> => {
    const body = cleanMessageBody(draft);
    if (!body || !openId || !userId) return false;
    try {
      const authorName = membershipFor(memberships, openId)?.displayName ?? defaultDisplayName(data?.accountName);
      append(await sendMessage({ groupId: openId, authorId: userId, authorName, body }));
      return true;
    } catch (caught) {
      problem("Your message didn't send", caught);
      return false;
    }
  };

  return {
    userId,
    isFirstLoad,
    error,
    refresh,
    groups,
    mine,
    others,
    waiting,
    open,
    choose: setChosen,
    messages,
    chatState,
    reloadChat: () => openId && void loadChat(openId),
    defaultName: defaultDisplayName(data?.accountName),
    suits: (group: CommunityGroup) => isRecommendedFor(group, data?.matchKeys ?? []),
    statusOf: (group: CommunityGroup) => membershipFor(memberships, group.id)?.status,
    join,
    decide,
    leave,
    post,
  };
}
