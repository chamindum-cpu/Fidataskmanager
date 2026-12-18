using System.Data;
using FidaTaskManager.Domain.Exceptions;
using FidaTaskManager.Domain.Interfaces;
using FidaTaskManager.Infrastructure.Configuration;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Options;

namespace FidaTaskManager.Infrastructure.Data;

public sealed class SqlConnectionFactory : ICentralDbConnectionFactory, ITenantConnectionFactory
{
    private readonly DatabaseOptions _options;
    private readonly ITenantContext _tenantContext;

    public SqlConnectionFactory(IOptions<DatabaseOptions> options, ITenantContext tenantContext)
    {
        _options = options.Value;
        _tenantContext = tenantContext;
    }

    public IDbConnection CreateCentralConnection() =>
        CreateConnectionForDatabase(_options.CentralDatabase);

    public IDbConnection CreateTenantConnection()
    {
        if (!_tenantContext.IsResolved || string.IsNullOrWhiteSpace(_tenantContext.DatabaseName))
            throw new TenantIsolationException("Tenant context is not resolved for this request.");

        return CreateConnectionForDatabase(_tenantContext.DatabaseName);
    }

    public IDbConnection CreateConnectionForDatabase(string databaseName)
    {
        var builder = new SqlConnectionStringBuilder
        {
            DataSource = $"{_options.Server},{_options.Port}",
            InitialCatalog = databaseName,
            UserID = _options.UserId,
            Password = _options.Password,
            Encrypt = _options.Encrypt,
            TrustServerCertificate = _options.TrustServerCertificate,
            MinPoolSize = 5,
            MaxPoolSize = _options.MaxPoolSize,
            Pooling = true,
            ConnectTimeout = 30,
            MultipleActiveResultSets = false
        };

        return new SqlConnection(builder.ConnectionString);
    }
}
