<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\College;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Throwable;

class CollegeAdminApiController extends Controller
{
    /**
     * 1. College Admins List (Mirrors web portal hrms.vcsguuhf.ac.in/college_admin)
     * GET /api/v1/college-admins
     */
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = (int) $request->input('per_page', 10);
            $search = trim((string) $request->input('search', ''));
            $status = $request->input('status');

            $query = DB::table('users')
                ->leftJoin('roles', 'users.role_users_id', '=', 'roles.id')
                ->select('users.*', 'roles.name as role_name')
                ->where('users.role_users_id', 3)
                ->orderBy('users.id', 'DESC');

            if (!empty($search)) {
                $query->where(function ($q) use ($search) {
                    $q->where('users.first_name', 'LIKE', "%{$search}%")
                      ->orWhere('users.last_name', 'LIKE', "%{$search}%")
                      ->orWhere('users.username', 'LIKE', "%{$search}%")
                      ->orWhere('users.email', 'LIKE', "%{$search}%")
                      ->orWhere('users.contact_no', 'LIKE', "%{$search}%");
                });
            }

            if ($status === 'active') {
                $query->where('users.is_active', 1);
            } elseif ($status === 'inactive') {
                $query->where('users.is_active', 0);
            }

            $collegeAdmins = $query->get();

            // Cache colleges for fast lookups
            $allColleges = DB::table('colleges')->get()->keyBy('id');

            $items = [];
            $serial = 1;

            foreach ($collegeAdmins as $head) {
                $collegeIds = !empty($head->college_id) ? explode(',', (string) $head->college_id) : [];
                $collegeIds = array_map('intval', array_filter($collegeIds));

                $collegeNames = [];
                foreach ($collegeIds as $cId) {
                    if (isset($allColleges[$cId])) {
                        $collegeNames[] = $allColleges[$cId]->name;
                    }
                }
                $collegeNamesStr = !empty($collegeNames) ? implode(', ', $collegeNames) : 'VCSG UUHF';

                $firstName = $head->first_name ?: '';
                $lastName = $head->last_name ?: '';
                $fullName = trim($firstName . ' ' . $lastName) ?: ($head->username ?: 'College Admin');

                $firstInitial = mb_substr($firstName ?: ($head->username ?: 'C'), 0, 1);
                $lastInitial = mb_substr($lastName ?: '', 0, 1);
                $initials = strtoupper($firstInitial . $lastInitial);
                if (strlen($initials) === 1 && strlen($firstName) > 1) {
                    $initials = strtoupper(mb_substr($firstName, 0, 2));
                }

                $avatarGradients = ['#F97316', '#EA580C', '#D97706', '#E11D48', '#DB2777', '#7C3AED'];
                $avatarColor = $avatarGradients[abs(crc32($head->username ?? '')) % count($avatarGradients)];

                $registeredOn = $head->created_at ? Carbon::parse($head->created_at)->format('d.m.Y') : '03.02.2026';

                $items[] = [
                    'id' => $head->id,
                    'serial_no' => $serial++,
                    'first_name' => $firstName,
                    'last_name' => $lastName,
                    'name' => $fullName,
                    'full_name' => $fullName,
                    'initials' => $initials,
                    'avatar_color' => $avatarColor,
                    'username' => $head->username,
                    'email' => $head->email ?: '',
                    'contact_no' => $head->contact_no ?: '',
                    'mobile_no' => $head->contact_no ?: '',
                    'role' => $head->role_name ?: 'College Admin',
                    'role_users_id' => $head->role_users_id,
                    'status' => $head->is_active == 1 ? 'Active' : 'Inactive',
                    'is_active' => (int) $head->is_active,
                    'college_id' => $collegeIds,
                    'college_ids' => $collegeIds,
                    'college' => $collegeNamesStr,
                    'college_names' => $collegeNamesStr,
                    'registered_on' => $registeredOn,
                    'created_at' => $head->created_at ? Carbon::parse($head->created_at)->toIso8601String() : null,
                ];
            }

            // Client-side college search filtering if requested
            if (!empty($search)) {
                $searchLower = strtolower($search);
                $items = array_values(array_filter($items, function ($it) use ($searchLower) {
                    return str_contains(strtolower($it['name']), $searchLower)
                        || str_contains(strtolower($it['username']), $searchLower)
                        || str_contains(strtolower($it['email']), $searchLower)
                        || str_contains(strtolower($it['contact_no']), $searchLower)
                        || str_contains(strtolower($it['college_names']), $searchLower);
                }));
            }

            $total = count($items);
            $page = (int) $request->input('page', 1);
            $offset = ($page - 1) * $perPage;
            $paginatedItems = array_slice($items, $offset, $perPage);

            return response()->json([
                'status' => 'success',
                'source' => 'LIVE_DATABASE',
                'data' => [
                    'items' => $paginatedItems,
                    'pagination' => [
                        'total' => $total,
                        'current_page' => $page,
                        'per_page' => $perPage,
                        'last_page' => $perPage > 0 ? (int) ceil($total / $perPage) : 1,
                    ],
                ],
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch college administrators: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * 2. Get Constituent Colleges List for Dropdowns
     * GET /api/v1/college-admins/colleges
     */
    public function colleges(): JsonResponse
    {
        try {
            $colleges = DB::table('colleges')
                ->select('id', 'name', 'location', 'status')
                ->orderBy('id', 'asc')
                ->get();

            return response()->json([
                'status' => 'success',
                'data' => $colleges,
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch colleges: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * 3. Single College Admin Details
     * GET /api/v1/college-admins/{id}
     */
    public function show($id): JsonResponse
    {
        try {
            $user = DB::table('users')
                ->leftJoin('roles', 'users.role_users_id', '=', 'roles.id')
                ->select('users.*', 'roles.name as role_name')
                ->where('users.id', $id)
                ->first();

            if (!$user) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'College Admin not found',
                ], 404);
            }

            $collegeIds = !empty($user->college_id) ? explode(',', (string) $user->college_id) : [];
            $collegeIds = array_map('intval', array_filter($collegeIds));

            $collegeNames = DB::table('colleges')
                ->whereIn('id', $collegeIds)
                ->pluck('name')
                ->toArray();

            $collegeNamesStr = !empty($collegeNames) ? implode(', ', $collegeNames) : 'VCSG UUHF';

            $firstName = $user->first_name ?: '';
            $lastName = $user->last_name ?: '';
            $fullName = trim($firstName . ' ' . $lastName) ?: ($user->username ?: 'College Admin');

            $firstInitial = mb_substr($firstName ?: ($user->username ?: 'C'), 0, 1);
            $lastInitial = mb_substr($lastName ?: '', 0, 1);
            $initials = strtoupper($firstInitial . $lastInitial);

            return response()->json([
                'status' => 'success',
                'data' => [
                    'id' => $user->id,
                    'first_name' => $firstName,
                    'last_name' => $lastName,
                    'name' => $fullName,
                    'full_name' => $fullName,
                    'initials' => $initials,
                    'username' => $user->username,
                    'email' => $user->email ?: '',
                    'contact_no' => $user->contact_no ?: '',
                    'mobile_no' => $user->contact_no ?: '',
                    'role' => $user->role_name ?: 'College Admin',
                    'role_users_id' => $user->role_users_id,
                    'status' => $user->is_active == 1 ? 'Active' : 'Inactive',
                    'is_active' => (int) $user->is_active,
                    'college_ids' => $collegeIds,
                    'college' => $collegeNamesStr,
                    'college_names' => $collegeNamesStr,
                    'registered_on' => $user->created_at ? Carbon::parse($user->created_at)->format('d.m.Y') : '03.02.2026',
                    'created_at' => $user->created_at ? Carbon::parse($user->created_at)->toIso8601String() : null,
                ],
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to retrieve college admin: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * 4. Create New College Admin
     * POST /api/v1/college-admins
     */
    public function store(Request $request): JsonResponse
    {
        try {
            $validator = Validator::make($request->all(), [
                'first_name' => 'required|string|max:100',
                'last_name' => 'nullable|string|max:100',
                'username' => 'required|string|max:50|unique:users,username',
                'email' => 'nullable|email|max:150|unique:users,email',
                'contact_no' => 'required|string|max:20|unique:users,contact_no',
                'password' => 'required|min:4',
                'college_id' => 'required',
                'status' => 'nullable',
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => 'validation_error',
                    'errors' => $validator->errors()->all(),
                ], 422);
            }

            $collegeIds = is_array($request->college_id)
                ? implode(',', $request->college_id)
                : (string) $request->college_id;

            $status = $request->input('status', 1);
            if ($status === 'Active' || $status === '1' || $status === 1 || $status === true) {
                $statusVal = 1;
            } else {
                $statusVal = 0;
            }

            $newId = DB::table('users')->insertGetId([
                'college_id' => $collegeIds,
                'first_name' => $request->first_name,
                'last_name' => $request->last_name,
                'username' => $request->username,
                'email' => $request->email,
                'contact_no' => $request->contact_no,
                'role_users_id' => 3, // College Admin role
                'password' => Hash::make($request->password),
                'is_active' => $statusVal,
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'College Admin successfully created.',
                'data' => [
                    'id' => $newId,
                    'username' => $request->username,
                    'full_name' => trim($request->first_name . ' ' . $request->last_name),
                ],
            ], 201);
        } catch (Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to create college admin: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * 5. Update College Admin
     * PUT /api/v1/college-admins/{id}
     */
    public function update(Request $request, $id): JsonResponse
    {
        try {
            $user = DB::table('users')->where('id', $id)->first();
            if (!$user) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'College Admin record not found',
                ], 404);
            }

            $validator = Validator::make($request->all(), [
                'first_name' => 'required|string|max:100',
                'last_name' => 'nullable|string|max:100',
                'username' => 'required|string|max:50|unique:users,username,' . $id,
                'email' => 'nullable|email|max:150|unique:users,email,' . $id,
                'contact_no' => 'required|string|max:20|unique:users,contact_no,' . $id,
                'password' => 'nullable|min:4',
                'college_id' => 'required',
                'status' => 'nullable',
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => 'validation_error',
                    'errors' => $validator->errors()->all(),
                ], 422);
            }

            $collegeIds = is_array($request->college_id)
                ? implode(',', $request->college_id)
                : (string) $request->college_id;

            $status = $request->input('status', $user->is_active);
            if ($status === 'Active' || $status === '1' || $status === 1 || $status === true) {
                $statusVal = 1;
            } else {
                $statusVal = 0;
            }

            $updateData = [
                'college_id' => $collegeIds,
                'first_name' => $request->first_name,
                'last_name' => $request->last_name,
                'username' => $request->username,
                'email' => $request->email,
                'contact_no' => $request->contact_no,
                'is_active' => $statusVal,
                'updated_at' => now(),
            ];

            if (!empty($request->password)) {
                $updateData['password'] = Hash::make($request->password);
            }

            DB::table('users')->where('id', $id)->update($updateData);

            return response()->json([
                'status' => 'success',
                'message' => 'College Admin successfully updated.',
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to update college admin: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * 6. Delete College Admin
     * DELETE /api/v1/college-admins/{id}
     */
    public function destroy($id): JsonResponse
    {
        try {
            $user = DB::table('users')->where('id', $id)->first();
            if (!$user) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'College Admin not found',
                ], 404);
            }

            DB::table('users')->where('id', $id)->delete();

            return response()->json([
                'status' => 'success',
                'message' => 'College Admin successfully deleted.',
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to delete college admin: ' . $e->getMessage(),
            ], 500);
        }
    }
}
