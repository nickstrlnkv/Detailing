# Build stage
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

# Copy csproj files and restore dependencies
COPY ["Detailing.Api/Detailing.Api.csproj", "Detailing.Api/"]
COPY ["Detailing.Core/Detailing.Core.csproj", "Detailing.Core/"]
COPY ["Detailing.Infrastructure/Detailing.Infrastructure.csproj", "Detailing.Infrastructure/"]
RUN dotnet restore "Detailing.Api/Detailing.Api.csproj"

# Copy everything else and build
COPY . .
WORKDIR "/src/Detailing.Api"
RUN dotnet build "Detailing.Api.csproj" -c Release -o /app/build

# Publish stage
FROM build AS publish
RUN dotnet publish "Detailing.Api.csproj" -c Release -o /app/publish /p:UseAppHost=false /p:SkipFrontendBuild=true

# Runtime stage
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final
WORKDIR /app
EXPOSE 80
EXPOSE 443

COPY --from=publish /app/publish .
ENTRYPOINT ["dotnet", "Detailing.Api.dll"]
