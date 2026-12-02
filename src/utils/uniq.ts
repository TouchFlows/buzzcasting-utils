const randomId = (length: number = 6): string => {
  return Math.random()
    .toString(36)
    .substring(2, length + 2);
};

export const uniq = (length?: number, existing: string[] = []) => {
  const limit: number = 100; // max tries to create unique id
  let attempts: number = 0; // how many attempts
  let id: string = "";
  while (id === "" && attempts < limit) {
    id = randomId(length); // create id
    if (existing.includes(id)) {
      // check unique
      id = ""; // reset id
      attempts++; // record failed attempt
    }
  }
  return id; // the id or "" if no unique id was found after max attempts
};
