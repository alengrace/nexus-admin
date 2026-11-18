using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NexusAdmin.Api.Data;
using NexusAdmin.Api.Dtos;
using NexusAdmin.Api.Entities;
using NexusAdmin.Api.Services;

namespace NexusAdmin.Api.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController(AppDbContext db, IPasswordHasher<User> hasher, TokenService tokens) : ControllerBase
{
    [AllowAnonymous]
    [HttpPost("login")]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest req, CancellationToken ct)
    {
        var email = req.Email.Trim();
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == email, ct);
        var result = user is null
            ? PasswordVerificationResult.Failed
            : hasher.VerifyHashedPassword(user, user.PasswordHash, req.Password);

        if (user is null || result == PasswordVerificationResult.Failed)
            return Problem(statusCode: StatusCodes.Status401Unauthorized, title: "Invalid email or password.");

        if (result == PasswordVerificationResult.SuccessRehashNeeded)
        {
            user.PasswordHash = hasher.HashPassword(user, req.Password);
            await db.SaveChangesAsync(ct);
        }

        var (token, expires) = tokens.Issue(user);
        return new AuthResponse(token, expires, user.ToDto());
    }

    [HttpGet("me")]
    public async Task<ActionResult<UserDto>> Me(CancellationToken ct)
    {
        var user = await db.Users.FindAsync([User.UserId()], ct);
        return user is null ? Unauthorized() : user.ToDto();
    }

    /// <summary>Updates name and email. Role is managed by administrators, not self-service.</summary>
    [HttpPut("me")]
    public async Task<ActionResult<UserDto>> UpdateProfile(ProfileInput input, CancellationToken ct)
    {
        var user = await db.Users.FindAsync([User.UserId()], ct);
        if (user is null) return Unauthorized();

        var email = input.Email.Trim();
        if (!string.Equals(email, user.Email, StringComparison.OrdinalIgnoreCase) &&
            await db.Users.AnyAsync(u => u.Email == email && u.Id != user.Id, ct))
            return Problem(statusCode: StatusCodes.Status409Conflict, title: "That email is already in use.");

        user.Name = input.Name.Trim();
        user.Email = email;
        await db.SaveChangesAsync(ct);
        return user.ToDto();
    }
}
