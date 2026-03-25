interface UserIdentityLike {
  id?: string | null;
  userId?: string | null;
  email?: string | null;
  userFullName?: string | null;
  fullName?: string | null;
  employeeName?: string | null;
  name?: string | null;
}

const getTrimmedValue = (value: string | null | undefined) => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
};

const getFirstAvailableValue = (...values: Array<string | null | undefined>) => {
  for (const value of values) {
    const trimmed = getTrimmedValue(value);
    if (trimmed) {
      return trimmed;
    }
  }

  return null;
};

export const getUserPrimaryLabel = (
  user: UserIdentityLike | null | undefined,
  fallback = '--',
) =>
  getFirstAvailableValue(
    user?.userFullName,
    user?.fullName,
    user?.employeeName,
    user?.name,
    user?.email,
    user?.id,
    user?.userId,
  ) ?? fallback;

export const getUserSecondaryLabel = (
  user: UserIdentityLike | null | undefined,
) => {
  const primary = getUserPrimaryLabel(user, '');
  const email = getTrimmedValue(user?.email);

  if (email && email !== primary) {
    return email;
  }

  const identifier = getFirstAvailableValue(user?.id, user?.userId);

  if (identifier && identifier !== primary) {
    return identifier;
  }

  return null;
};

export const getUserOptionLabel = (
  user: UserIdentityLike | null | undefined,
  fallback = '--',
) => {
  const primary = getUserPrimaryLabel(user, fallback);
  const secondary = getUserSecondaryLabel(user);

  return secondary ? `${primary} • ${secondary}` : primary;
};
