using System.Data;

namespace FidaTaskManager.Infrastructure.Data;

public interface ICentralDbConnectionFactory
{
    IDbConnection CreateCentralConnection();
}
