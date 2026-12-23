// Loopback hosts, Docker's host alias, single-label hosts (Compose services
// like `db`) and Unix sockets count as local. Anything with a dot is remote.
const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]", "host.docker.internal"];

export const isLocalDatabaseUrl = (databaseUrl: string) => {
	if (!URL.canParse(databaseUrl)) return false;
	const { hostname } = new URL(databaseUrl);
	return !hostname || LOCAL_HOSTS.includes(hostname) || !hostname.includes(".");
};
