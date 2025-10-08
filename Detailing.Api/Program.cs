using Detailing.Core.Entities;
using Detailing.Infrastructure.Data;

namespace Detailing.Api;

public class Program
{
    public static void Main(string[] args)
    {
        var builder = WebApplication.CreateBuilder(args);

        // Add services to the container.

        builder.Services.AddControllers();
        // Learn more about configuring Swagger/OpenAPI at https://aka.ms/aspnetcore/swashbuckle
        builder.Services.AddEndpointsApiExplorer();
        builder.Services.AddSwaggerGen();

        var app = builder.Build();

        // Configure the HTTP request pipeline.
        if (app.Environment.IsDevelopment())
        {
            app.UseSwagger();
            app.UseSwaggerUI();
        }

        app.UseHttpsRedirection();

        app.UseAuthorization();




        using (var context = new DetailingDatabaseContext())
        {
            List<User> users = context.Users.ToList();
            foreach (var user in users)
            {
                Console.WriteLine(user.Username);
            }
        }


        app.MapControllers();

        app.Run();
    }
}
