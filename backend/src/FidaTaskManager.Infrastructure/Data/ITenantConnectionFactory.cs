using System.Data;

namespace FidaTaskManager.Infrastructure.Data;

public interface ITenantConnectionFactory
{
    IDbConnection CreateTenantConnection();
    IDbConnection CreateConnectionForDatabase(string databaseName);
}
