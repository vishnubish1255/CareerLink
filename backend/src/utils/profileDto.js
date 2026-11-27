function toProfileDto(profile) {
  return {
    id: profile._id.toString(),
    name: profile.name,
    profession: profile.profession,
    details: profile.details,
    connectedUsernames: profile.connectedUsernames || [],
    hasResume: Boolean(profile.resumeFileId),
  };
}

module.exports = toProfileDto;
