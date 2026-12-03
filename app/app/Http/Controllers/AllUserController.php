<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\Client;
use App\Models\Role_User;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Spatie\Permission\Models\Role;


class AllUserController extends Controller
{

    public function index()
    {

        $logged_user = auth()->user();



        if($logged_user->can('view-user')){

            $users = User::with(['RoleUser', 'employee.college'])
            ->leftJoin('employees', 'users.id', '=', 'employees.id')
            ->orderBy('employees.college_id')
            ->select('users.*')
            ->where('users.role_users_id','!=',1)
            ->where('users.role_users_id','!=',3)
            ->get();
        }elseif(auth()->user()->role_users_id == 3){
            $users = User::with(['RoleUser', 'employee.college'])
            ->leftJoin('employees', 'users.id', '=', 'employees.id')
            ->orderBy('employees.college_id')
            ->select('users.*')
            ->where('users.role_users_id','!=',1)
            ->where('users.role_users_id','!=',3)
            ->whereIn('employees.college_id', explode(',', auth()->user()->college_id))
            ->get();

        }


        if ($logged_user->can('view-user') || auth()->user()->role_users_id == 3) {
            if (request()->ajax()) {

                return datatables()->of($users)
                    ->setRowId(function ($user) {
                        return $user->id;
                    })
                    ->addColumn('username', function ($row) {
                        $profile_url = $row->profile_photo
                            ? url("uploads/profile_photos/" . $row->profile_photo)
                            : url("logo/avatar.jpg");

                        $profile_photo = '<img src="' . $profile_url . '" class="profile-photo md rounded-circle" style="height:48px;width:48px;min-width:48px;object-fit:cover;border:2.5px solid rgba(124,58,237,0.35);box-shadow:0 3px 10px rgba(124,58,237,0.22);display:block;margin:auto;"/>';

                        $employee = $row->employee;

                        // Check if employee, first_name, last_name, and prefix_name are not null
                        $full_name_html = '';
                        if (
                            $employee &&
                            !is_null($employee->first_name) &&
                            !is_null($employee->last_name) &&
                            !is_null(optional($employee->namePrefix)->prefix_name)
                        ) {
                            $prefix = $employee->namePrefix->prefix_name;
                            $full_name = trim($prefix . ' ' . $employee->first_name . ' ' . $employee->last_name);
                            $full_name_html = "<span class='d-block text-bold' style='color:#7C3AED; font-weight:700; font-size:14.5px;'>" . $full_name . "</span>";
                        }

                        $username = "<span><b style='color:#0284c7;'>UID :</b> &nbsp;" . $row->username . "</span>";

                        $college_name = $row->employee && $row->employee->college
                            ? "<span><b style='color:#0284c7;'>College/Institute/University : </b> &nbsp;" . $row->employee->college->name . "</span>"
                            : "<span><b style='color:#0284c7;'>College/Institute/University : </b> N/A</span>";

                        $role = '<b style="color:#0284c7;">Role : </b> ' . ($row->RoleUser ? $row->RoleUser->name : 'N/A');

                        return "<div class='d-flex align-items-center' style='gap:14px;'>
                                    <div class='d-flex align-items-center justify-content-center flex-shrink-0' style='width:52px;height:52px;'>" . $profile_photo . "</div>
                                    <div class='text-left'>" . $full_name_html . $username . "<br>" . $college_name . "<br>" . $role . "</div>
                                </div>";
                    })
                    ->addColumn('contacts', function ($row) {
                        $contact_no = "<i class='text-success fa fa-phone' title='Phone'></i>&nbsp;" . $row->contact_no;
                        if ($row->email != null) {
                            $email = "<i class='fa fa-envelope text-warning' title='Email'></i>&nbsp;" . $row->email;
                            return $email . '</br>' . $contact_no;
                        } else {
                            return $contact_no;
                        }
                    })
                    ->addColumn('login_info', function ($row) {
                        // return '<b>Last Login Date :</b> ' . $row->last_login_date . '</br>' . '<b>Last Login IP :</b> ' . $row->last_login_ip;
                        return '<b class="text-info">Last Login Date : </b> ' . $row->last_login_date;
                    })
                    ->addColumn('action', function ($data) {
                        $button = '';
                        if (auth()->user()->can('edit-user') || auth()->user()->role_users_id == 3) {
                            if ($data->role_users_id != 1) {
                                $button = '<button type="button" name="edit" id="' . $data->id . '" class="edit btn btn-primary btn-sm"><i class="dripicons-document-edit"></i></button>';
                                $button .= '&nbsp;&nbsp;';
                            } else {
                                if ($data->id == auth()->user()->id) {
                                    $button = '<button type="button" name="edit" id="' . $data->id . '" class="edit btn btn-primary btn-sm"><i class="dripicons-document-edit"></i></button>';
                                    $button .= '&nbsp;&nbsp;';
                                }
                            }

                        }
                        // if (auth()->user()->can('delete-user') || auth()->user()->role_users_id == 3) {

                        //     if ($data->role_users_id != 1) {
                        //         $button .= '<button type="button" name="delete" id="' . $data->id . '" class="delete btn btn-danger btn-sm"><i class="dripicons-cross"></i></button>';
                        //     }
                        // }

                        return $button;
                    })
                    ->rawColumns(['username', 'contacts', 'login_info', 'action'])
                    ->make(true);

            }
            return view('all_user.index');
        }
        return abort('403', __('You are not authorized'));
    }


    public function edit($id)
    {

        if (request()->ajax()) {
            $data = User::findOrFail($id);
            return response()->json(['data' => $data]);
        }
    }

    // public function add_user_form()
    // {

    // 	$logged_user = auth()->user();

    // 	if ($logged_user->can('store-user'))
    // 	{

    // 		$data['roles'] = Role_User::select('id', 'role_name')->limit(2)->get();

    // 		return view('all_user.add_user_form', $data);
    // 	}

    // 	return abort('403', __('You are not authorized'));
    // }


    public function add_user_process(Request $request)
    {
        $logged_user = auth()->user();
        if ($logged_user->can('store-employee') || auth()->user()->role_users_id == 3) {
            $validator = Validator::make(
                $request->all(),
                [
                    'first_name' => 'required',
                    'last_name' => 'required',
                    'uid' => 'required|unique:users',
                    'email' => 'nullable|email|unique:users',
                    'contact_no' => 'required|unique:users',
                    'password' => 'required|min:4|confirmed',
                    'profile_photo' => 'nullable|image|max:10240|mimes:jpeg,png,jpg,gif',
                ]
            );



            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }

            $data = [];
            $data['first_name'] = $request->first_name;
            $data['last_name'] = $request->last_name;
            $data['uid'] = strtolower(trim($request->uid));
            $data['contact_no'] = $request->contact_no;
            $data['email'] = strtolower(trim($request->email));
            $data['password'] = bcrypt($request->password);
            $data['is_active'] = $request->is_active;
            $data['role_users_id'] = 1;

            $photo = $request->profile_photo;
            $file_name = null;


            if (isset($photo)) {
                $new_user = $request->username;
                if ($photo->isValid()) {
                    $file_name = preg_replace('/\s+/', '', $new_user) . '_' . time() . '.' . $photo->getClientOriginalExtension();
                    $photo->storeAs('profile_photos', $file_name);
                    $data['profile_photo'] = $file_name;
                }
            }

            $user = User::create($data);


            $user->syncRoles(1);

            return response()->json(['success' => __('Data Added successfully.')]);
        }


        return abort('403', __('You are not authorized'));

    }

    public function process_update(Request $request)
    {
        //dd($request->all());
        if (!env('USER_VERIFIED')) {
            return response()->json(['success' => 'This feature is disabled for demo!']);
        }

        $logged_user = auth()->user();

        if ($logged_user->can('edit-user') || auth()->user()->role_users_id == 3) {
            $id = $request->hidden_id;

            $validator = Validator::make(
                $request->all(),
                [
                    // 'first_name' => 'required',
                    // 'last_name' => 'required',
                    // 'uid' => 'required|unique:users,uid,' . $id,
                    // 'email' => 'nullable|email|unique:users,email,' . $id,
                    // 'contact_no' => 'required|unique:users,contact_no,' . $id,
                    'password' => 'nullable|min:4|confirmed',
                    'profile_photo' => 'nullable|image|max:10240|mimes:jpeg,png,jpg,gif',
                ]
            );

            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }


            $data = [];

            // $data['first_name'] = $request->first_name;
            // $data['last_name'] = $request->last_name;
            // $data['uid'] = strtolower(trim($request->uid));
            // $data['contact_no'] = $request->contact_no;
            // $data['email'] = strtolower(trim($request->email));
            $data['is_active'] = $request->is_active;

            // $photo = $request->profile_photo;
            // $file_name = null;


            // if (isset($photo)) {
            //     $new_user = $request->username;
            //     if ($photo->isValid()) {
            //         $file_name = preg_replace('/\s+/', '', $new_user) . '_' . time() . '.' . $photo->getClientOriginalExtension();
            //         $photo->storeAs('profile_photos', $file_name);
            //         $data['profile_photo'] = $file_name;
            //     }
            // }

            // if (isset($request->password))
            // {
            // 	$data['password'] = bcrypt($request->password);
            // }
            if ($request->password) {
                $data['password'] = bcrypt($request->password);
            }
            //dd($data,$id);
            User::whereId($id)->update($data);

            // Employee::whereId($id)->update(['first_name' => $data['first_name'], 'last_name' => $data['last_name'], 'email' => $data['email'], 'contact_no' => $data['contact_no'], 'is_active' => $data['is_active']]);
            Employee::whereId($id)->update(['is_active' => $data['is_active']]);

            return response()->json(['success' => __('Data is successfully updated')]);
        }

        return response()->json(['success' => __('You are not authorized')]);

    }

    public function login_info()
    {
        $logged_user = auth()->user();

            $auth_employee_id = Employee::where('id', auth()->user()->id)->where('is_active', 1)->first();


            $login_info = User::select(
                'employees.skype_id',
                'employees.fb_id',
                'employees.twitter_id',
                'employees.linkedIn_id',
                'employees.whatsapp_id',
                'employees.research_gate_link',
                'users.id',
                'users.first_name',
                'users.last_name',
                'users.email',
                'users.contact_no',
                'employees.designation_id',
                'designations.designation_name as designation_name',
                'employees.department_id',
                'departments.department_name',
                'employees.prefix_id',
                'name_prefixes.prefix_name',
                'employees.college_id',
                'colleges.name as college_name'
            )
            ->join('employees', 'employees.id', '=', 'users.id')
            ->leftJoin('designations', 'designations.id', '=', 'employees.designation_id')
            ->leftJoin('departments', 'departments.id', '=', 'employees.department_id')
            ->leftJoin('name_prefixes', 'name_prefixes.id', '=', 'employees.prefix_id')
            ->leftJoin('colleges', 'colleges.id', '=', 'employees.college_id')
            ->with('roles')
            // ->latest('users.last_login_date')
            ->orderBy('employees.college_id')
            ->get();


            return view('all_user.login_info', ['login_info' => $login_info]);

    }

    public function user_roles()
    {
        $logged_user = auth()->user();
        if (auth()->user()->role_users_id == 1) {
            $roles = Role::where('is_active', 1)->select('id', 'name')->get();
            // $roles = Role::where('id', '!=', 3)->where('is_active', 1)->select('id', 'name')->get();
        } else {
            $roles = Role::where('id', '!=', 1)->where('id', '!=', 3)->where('is_active', 1)->select('id', 'name')->get();
        }


        if ($logged_user->can('role-access-user') || auth()->user()->role_users_id == 3) {
            $users = User::with('roles')->get();

            //return $users;

            if (request()->ajax()) {
                return datatables()->of($users)
                    ->addColumn('role_name', function ($row) {
                        foreach ($row->roles as $role) {
                            return $role->name;
                        };

                        return null;
                    })
                    ->setRowId(function ($user) {
                        return $user->id;
                    })
                    ->addColumn('role-access-user', function ($data) {
                        return '';
                    })
                    ->make(true);
            }


            return view('all_user.user_roles', compact('roles'));
        }

        return abort('403', __('You are not authorized'));

    }


    public function delete_user($id)
    {
        if (!env('USER_VERIFIED')) {
            return response()->json(['success' => 'This feature is disabled for demo!']);
        }

        $logged_user = auth()->user();

        if ($logged_user->can('delete-user') || auth()->user()->role_users_id == 3) {
            $user = User::findOrFail($id);
            $file_path = $user->profile_photo;

            if ($file_path) {
                $file_path = public_path('uploads/profile_photos/' . $file_path);
                if (file_exists($file_path)) {
                    unlink($file_path);
                }
            }

            $user->delete();

            return response()->json(['success' => __('Data is successfully deleted')]);

        }

        return response()->json(['success' => __('You are not authorized')]);
    }


    public function delete_by_selection(Request $request)
    {

        if (!env('USER_VERIFIED')) {
            return response()->json(['error' => 'This feature is disabled for demo!']);
        }
        $logged_user = auth()->user();


        if ($logged_user->can('delete-user') || auth()->user()->role_users_id == 3) {
            $user_id = $request['userIdArray'];

            $user = User::whereIntegerInRaw('id', $user_id)->where('role_users_id', '!=', 1);

            if ($user->delete()) {
                return response()->json(['success' => __('Multi Delete', ['key' => trans('file.User')])]);
            } else {
                return response()->json(['error' => 'Error selected users can not be deleted']);
            }
        }

        return response()->json(['success' => __('You are not authorized')]);
    }


    public function emergency_contacts($id)
    {
        $logged_user = auth()->user();


        $auth_employee_id = Employee::where('id', $id)->where('is_active', 1)->first();

            $login_info = DB::table('employee_contacts')
            ->leftjoin('employees', 'employees.id', '=', 'employee_contacts.employee_id')
            ->leftJoin('name_prefixes', 'name_prefixes.id', '=', 'employees.prefix_id')
            ->leftJoin('countries', 'countries.id', '=', 'employee_contacts.country_id')
            ->select(
                'employee_contacts.*',
                'employees.first_name',
                'employees.last_name',
                'name_prefixes.prefix_name',
                'countries.name as country_name',
            )
            ->where('employee_contacts.employee_id', $auth_employee_id->id)
            ->get();



        return view('all_user.emergency_contact', ['login_info' => $login_info]);

    }

    public function social_profile($id)
    {
        $logged_user = auth()->user();


            $auth_employee_id = Employee::where('id', $id)->where('is_active', 1)->first();



                $login_info = DB::table('employees')

                ->select(
                    'employees.*',
                )
                ->where('employees.id', $auth_employee_id->id)
                ->first();


            return view('all_user.social_profile', ['employee' => $login_info]);

    }
}
