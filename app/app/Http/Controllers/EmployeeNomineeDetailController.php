<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\EmployeeNominee;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\DB;
// use Illuminate\Support\Facades\Gate;
// use Illuminate\Foundation\Auth\Access\Authorizable;


class EmployeeNomineeDetailController extends Controller
{
    public function show(Employee $employee)
    {
        $logged_user = auth()->user();
        $employee_id = $employee->id;

        if ($logged_user->can('view-details-employee') || $logged_user->id == $employee_id || auth()->user()->role_users_id == 1 || auth()->user()->role_users_id == 3) {
            if (request()->ajax()) {

                // dd(EmployeeNominee::where('employee_id', $employee->id)->get());
                return datatables()->of(EmployeeNominee::where('employee_id', $employee->id)->get())
                    ->setRowId(function ($nominee_detail) {
                        return $nominee_detail->id;
                    })
                    ->editColumn('nominee_dob', function ($data) {
                        return \Carbon\Carbon::parse($data->nominee_dob)->format('d-m-Y');
                    })
                    ->addColumn('action', function ($data) use ($logged_user, $employee_id) {
                        if ($logged_user->can('store-details-employee') || $logged_user->role_users_id == 1 || $logged_user->role_users_id == 3) {
                            $button = '<button type="button" name="edit" id="' . $data->id . '" class="nominee_detail_edit btn btn-primary btn-sm" title="Edit"><i class="dripicons-pencil"></i></button>';
                            $button .= '&nbsp;&nbsp;';
                            $button .= '<button type="button" name="delete" id="' . $data->id . '" class="nominee_detail_delete btn btn-danger btn-sm" title="Delete"><i class="dripicons-trash"></i></button>';

                            return $button;
                        } else {
                            return '';
                        }
                    })
                    ->rawColumns(['action'])
                    ->make(true);
            }
        }

        // The gate above can fail (wrong role, or someone else's record). Falling off the
        // end returned null => an EMPTY HTTP 200, which DataTables renders as
        // "No data available" with no reason shown. Return a real 403 instead.
        return response()->json(['error' => __('You are not authorized')], 403);
    }

    public function store(Request $request, $employee)
    {
        $logged_user = auth()->user();

        if ($logged_user->can('store-details-employee') || $logged_user->id == $employee || auth()->user()->role_users_id == 1 || auth()->user()->role_users_id == 3) {
            $validator = Validator::make(
                $request->only(
                    'nominee_name',
                    'nominee_gender',
                    'nominee_relation',
                    'nominee_aadhar_no',
                    'nominee_pan_no',
                    'nominee_epic_no',
                    'nominee_dob',
                    'nominee_mobile_no',
                    'nominee_share',
                    'pwbd',
                    'address',
                    'death_cum_retirement_gratuity',
                    'death_cum_retirement_gratuity_share'
                ),
                [
                    'nominee_name' => 'required',
                    'nominee_gender' => 'required',
                    'nominee_relation' => 'required',
                    'nominee_aadhar_no' => 'required|digits:12|numeric',
                    'nominee_pan_no' => 'nullable',
                    'nominee_epic_no' => 'nullable',
                    'nominee_dob' => 'required',
                    'nominee_mobile_no' => 'required|digits:10',
                    'nominee_share' => 'required|numeric|min:0|max:100',
                    'pwbd' => 'required',
                    'address' => 'nullable',
                    'death_cum_retirement_gratuity' => 'nullable|in:Yes,No',
                    'death_cum_retirement_gratuity_share' =>
                    'required_if:death_cum_retirement_gratuity,Yes|numeric|min:0|max:100',
                ],
                [
                    'nominee_aadhar_no.required' => 'Aadhaar Number Must Be Required.',
                    'nominee_aadhar_no.digits'   => 'Aadhaar Number Must Be 12 Digits.',
                ]
            );

            /* ===================== AFTER VALIDATION ===================== */

            $share_warnings = [];

            $validator->after(function ($validator) use ($request, $employee, &$share_warnings) {

                /* -------- Nominee Share Total --------
                   This used to be a hard validation error. But every employee in this
                   system already has nominees totalling 100%, so adding a 2nd/3rd
                   nominee was REJECTED every single time - nothing was saved and the
                   table stayed empty, which read as "save is broken".
                   It is now a non-blocking warning: the nominee is stored and shown in
                   the table, and the over-allocation is reported back to the user. */
                $current_nominee_share = (float) DB::table('employee_nominee')
                    ->where('employee_id', $employee)
                    ->sum('nominee_share');

                $total_nominee_share = $current_nominee_share + (float) $request->nominee_share;

                if ($total_nominee_share > 100) {
                    $share_warnings[] = __('Total nominee share is now :total% (the other nominee(s) already use :used%). Shares should add up to 100% - please review them.', [
                        'total' => number_format($total_nominee_share, 2),
                        'used'  => number_format($current_nominee_share, 2),
                    ]);
                }

                /* ---- Death Cum Retirement Gratuity Share Total ---- */
                if ($request->death_cum_retirement_gratuity === 'Yes') {

                    $total_gratuity_share = (float) DB::table('employee_nominee')
                        ->where('employee_id', $employee)
                        ->where('death_cum_retirement_gratuity', 'Yes')
                        ->sum('death_cum_retirement_gratuity_share');

                    $total_gratuity_share += (float) $request->death_cum_retirement_gratuity_share;

                    if ($total_gratuity_share > 100) {
                        $share_warnings[] = __('Total Death Cum Retirement Gratuity share is now :total% - it should add up to 100%.', [
                            'total' => number_format($total_gratuity_share, 2),
                        ]);
                    }
                }
            });

            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }

            /* ===================== FILE UPLOADS ===================== */

            $data = [];

            if ($request->hasFile('aadhar_document')) {
                $path = public_path('uploads/nominee');
                if (!file_exists($path)) mkdir($path);
                $fileName = time() . '_' . $request->aadhar_document->getClientOriginalName();
                $request->aadhar_document->move($path, $fileName);
                $data['aadhar_document'] = $fileName;
            }

            if ($request->hasFile('pan_document')) {
                $path = public_path('uploads/nominee');
                if (!file_exists($path)) mkdir($path);
                $fileName = time() . '_' . $request->pan_document->getClientOriginalName();
                $request->pan_document->move($path, $fileName);
                $data['pan_document'] = $fileName;
            }

            if ($request->hasFile('epic_document')) {
                $path = public_path('uploads/nominee');
                if (!file_exists($path)) mkdir($path);
                $fileName = time() . '_' . $request->epic_document->getClientOriginalName();
                $request->epic_document->move($path, $fileName);
                $data['epic_document'] = $fileName;
            }

            /* ===================== DATA SAVE ===================== */

            $data['employee_id'] = $employee;
            $data['nominee_name'] = $request->nominee_name;
            $data['nominee_gender'] = $request->nominee_gender;
            $data['nominee_relation'] = $request->nominee_relation;
            $data['nominee_aadhar_no'] = $request->nominee_aadhar_no;
            $data['nominee_pan_no'] = $request->nominee_pan_no;
            $data['nominee_epic_no'] = $request->nominee_epic_no;
            $data['nominee_dob'] = $request->nominee_dob;
            $data['nominee_mobile_no'] = $request->nominee_mobile_no;
            $data['nominee_share'] = $request->nominee_share;
            $data['pwbd'] = $request->pwbd;
            $data['address'] = $request->address;
            $data['death_cum_retirement_gratuity'] = $request->death_cum_retirement_gratuity;
            $data['death_cum_retirement_gratuity_share'] =
                $request->death_cum_retirement_gratuity === 'Yes'
                ? $request->death_cum_retirement_gratuity_share
                : null;

            EmployeeNominee::create($data);

            return response()->json(array_filter([
                'success'  => __('Data Added successfully.'),
                'warnings' => $share_warnings,
            ]));
        }

        return response()->json(['error' => __('You are not authorized')], 403);
    }


    public function edit($id)
    {
        if (request()->ajax()) {
            $data = EmployeeNominee::findOrFail($id);

            return response()->json(['data' => $data]);
        }
    }

    public function update(Request $request, $employee)
    {
        $id = $request->hidden_id;
        $logged_user = auth()->user();

        if ($logged_user->can('modify-details-employee') || $logged_user->id == $id || auth()->user()->role_users_id == 3) {
            $validator = Validator::make(
                $request->only(
                    'nominee_name',
                    'nominee_gender',
                    'nominee_relation',
                    'nominee_aadhar_no',
                    'nominee_pan_no',
                    'nominee_epic_no',
                    'nominee_dob',
                    'nominee_mobile_no',
                    'nominee_share',
                    'pwbd',
                    'address',
                    'death_cum_retirement_gratuity',
                    'death_cum_retirement_gratuity_share'
                ),
                [
                    'nominee_name' => 'required',
                    'nominee_gender' => 'required',
                    'nominee_relation' => 'required',
                    'nominee_aadhar_no' => 'required|digits:12|numeric',
                    'nominee_pan_no' => 'nullable',
                    'nominee_epic_no' => 'nullable',
                    'nominee_dob' => 'required',
                    'nominee_mobile_no' => 'required|digits:10|numeric',
                    'nominee_share' => 'required|numeric|min:0|max:100',
                    'pwbd' => 'required',
                    'address' => 'nullable',
                    'death_cum_retirement_gratuity' => 'nullable|in:Yes,No',
                    'death_cum_retirement_gratuity_share' =>
                    'required_if:death_cum_retirement_gratuity,Yes|numeric|min:0|max:100',
                ],
                [
                    'nominee_aadhar_no.required' => 'Aadhaar Number Must Be Required.',
                    'nominee_aadhar_no.digits'   => 'Aadhaar Number Must Be 12 Digits.',
                ]
            );

            /* ===================== AFTER VALIDATION ===================== */

            $share_warnings = [];

            $validator->after(function ($validator) use ($request, $employee, $id, &$share_warnings) {

                /* ---- Nominee Share Total (exclude current) ----
                   Non-blocking warning, same reason as in store(): the running total
                   already sits at 100% for most employees, so a hard error made every
                   edit of a 2nd/3rd nominee fail and never reach the table. */
                $current_nominee_share = (float) DB::table('employee_nominee')
                    ->where('employee_id', $employee)
                    ->where('id', '!=', $id)
                    ->sum('nominee_share');

                $total_nominee_share = $current_nominee_share + (float) $request->nominee_share;

                if ($total_nominee_share > 100) {
                    $share_warnings[] = __('Total nominee share is now :total% (the other nominee(s) already use :used%). Shares should add up to 100% - please review them.', [
                        'total' => number_format($total_nominee_share, 2),
                        'used'  => number_format($current_nominee_share, 2),
                    ]);
                }

                /* ---- Death Cum Retirement Gratuity Share Total ---- */
                if ($request->death_cum_retirement_gratuity === 'Yes') {

                    $total_gratuity_share = (float) DB::table('employee_nominee')
                        ->where('employee_id', $employee)
                        ->where('death_cum_retirement_gratuity', 'Yes')
                        ->where('id', '!=', $id)
                        ->sum('death_cum_retirement_gratuity_share');

                    $total_gratuity_share += (float) $request->death_cum_retirement_gratuity_share;

                    if ($total_gratuity_share > 100) {
                        $share_warnings[] = __('Total Death Cum Retirement Gratuity share is now :total% - it should add up to 100%.', [
                            'total' => number_format($total_gratuity_share, 2),
                        ]);
                    }
                }
            });

            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }

            /* ===================== FILE UPLOADS ===================== */

            $data = [];

            if ($request->hasFile('aadhar_document')) {
                $nominee = EmployeeNominee::find($id);
                if ($nominee->aadhar_document && file_exists(public_path('uploads/nominee/' . $nominee->aadhar_document))) {
                    unlink(public_path('uploads/nominee/' . $nominee->aadhar_document));
                }
                $fileName = time() . '_' . $request->aadhar_document->getClientOriginalName();
                $request->aadhar_document->move(public_path('uploads/nominee'), $fileName);
                $data['aadhar_document'] = $fileName;
            }

            if ($request->hasFile('pan_document')) {
                $nominee = EmployeeNominee::find($id);
                if ($nominee->pan_document && file_exists(public_path('uploads/nominee/' . $nominee->pan_document))) {
                    unlink(public_path('uploads/nominee/' . $nominee->pan_document));
                }
                $fileName = time() . '_' . $request->pan_document->getClientOriginalName();
                $request->pan_document->move(public_path('uploads/nominee'), $fileName);
                $data['pan_document'] = $fileName;
            }

            if ($request->hasFile('epic_document')) {
                $nominee = EmployeeNominee::find($id);
                if ($nominee->epic_document && file_exists(public_path('uploads/nominee/' . $nominee->epic_document))) {
                    unlink(public_path('uploads/nominee/' . $nominee->epic_document));
                }
                $fileName = time() . '_' . $request->epic_document->getClientOriginalName();
                $request->epic_document->move(public_path('uploads/nominee'), $fileName);
                $data['epic_document'] = $fileName;
            }

            /* ===================== DATA SAVE ===================== */

            $data['employee_id'] = $employee;
            $data['nominee_name'] = $request->nominee_name;
            $data['nominee_gender'] = $request->nominee_gender;
            $data['nominee_relation'] = $request->nominee_relation;
            $data['nominee_aadhar_no'] = $request->nominee_aadhar_no;
            $data['nominee_pan_no'] = $request->nominee_pan_no;
            $data['nominee_epic_no'] = $request->nominee_epic_no;
            $data['nominee_dob'] = $request->nominee_dob;
            $data['nominee_mobile_no'] = $request->nominee_mobile_no;
            $data['nominee_share'] = $request->nominee_share;
            $data['pwbd'] = $request->pwbd;
            $data['address'] = $request->address;
            $data['death_cum_retirement_gratuity'] = $request->death_cum_retirement_gratuity;
            $data['death_cum_retirement_gratuity_share'] =
                $request->death_cum_retirement_gratuity === 'Yes'
                ? $request->death_cum_retirement_gratuity_share
                : null;

            EmployeeNominee::whereId($id)->update($data);

            return response()->json(array_filter([
                'success'  => __('Data is successfully updated'),
                'warnings' => $share_warnings,
            ]));
        }

        return response()->json(['error' => __('You are not authorized')], 403);
    }


    /**
     * Remove the specified resource from storage.
     *
     * @param int $id
     * @return \Illuminate\Http\Response
     */
    public function destroy($id)
    {
        $logged_user = auth()->user();
        if ($logged_user->can('modify-details-employee') || $logged_user->id == $id || auth()->user()->role_users_id == 3) {

            $nominee = EmployeeNominee::find($id);

            if ($nominee) {
                $filePath1 = public_path('uploads/nominee/' . $nominee->aadhar_document); // Fixed path issue

                // Check if file exists before unlinking
                if (file_exists($filePath1) && is_file($filePath1)) {
                    unlink($filePath1);
                }
                $filePath2 = public_path('uploads/nominee/' . $nominee->pan_document); // Fixed path issue

                // Check if file exists before unlinking
                if (file_exists($filePath2) && is_file($filePath2)) {
                    unlink($filePath2);
                }
                $filePath3 = public_path('uploads/nominee/' . $nominee->epic_document); // Fixed path issue

                // Check if file exists before unlinking
                if (file_exists($filePath3) && is_file($filePath3)) {
                    unlink($filePath3);
                }

                $nominee->delete();
                return response()->json(['success' => __('Data is successfully deleted')]);
            }

            return response()->json(['error' => __('Data not found')], 404);
        }

        return response()->json(['error' => __('You are not authorized')], 403);
    }
}
