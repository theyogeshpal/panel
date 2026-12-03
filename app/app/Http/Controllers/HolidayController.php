<?php

namespace App\Http\Controllers;

use App\Models\College;
use App\Models\Holiday;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Validator;
use Carbon\Carbon;

class HolidayController extends Controller
{

	/**
	 * Display a listing of the resource.
	 *
	 * @return Response
	 */
	public function index()
	{
		$logged_user = auth()->user();
		$colleges = College::select('id', 'name')->get();

		if ($logged_user->can('view-holiday')) {
			if (request()->ajax()) {
				$holidays = Holiday::with('college')
					->selectRaw('holidays.*, YEAR(start_date) as year')
					->orderByDesc('year')
					->orderBy('start_date')
					->get();

				return datatables()->of($holidays)
					->setRowId(function ($holiday) {
						return $holiday->id;
					})
					->addColumn('college_name', fn($row) => $row->college->name ?? '')
					->addColumn('year', fn($row) => $row->year ?? date('Y', strtotime($row->start_date)))
					->addColumn('action', function ($data) {
						$button = '<button type="button" name="show" id="' . $data->id . '" class="show_new btn btn-success btn-sm"><i class="dripicons-preview"></i></button>';
						if (auth()->user()->can('edit-holiday')) {
							$button .= '&nbsp;<button type="button" name="edit" id="' . $data->id . '" class="edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
						}
						// if (auth()->user()->can('delete-holiday')) {
						// 	$button .= '&nbsp;<button type="button" name="delete" id="' . $data->id . '" class="delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
						// }
						return $button;
					})
					->rawColumns(['action'])
					->make(true);
			}

			return view('timesheet.holiday.index', compact('colleges'));
		}

		return abort('403', __('You are not authorized'));
	}



	/**
	 * Store a newly created resource in storage.
	 *
	 * @param Request $request
	 * @return Response
	 */
	public function store(Request $request)
	{
		$logged_user = auth()->user();


		if ($logged_user->can('store-holiday')) {
			$validator = Validator::make(
				$request->only('event_name', 'description', 'start_date', 'end_date', 'college_id', 'status'),
				[
					'event_name' => 'required',
					'start_date' => 'required',
					'end_date' => 'required|after_or_equal:start_date',
					'college_id' => 'nullable',
					// 'is_publish' => 'required',
					'status' => 'required',
				]
			);


			if ($validator->fails()) {
				return response()->json(['errors' => $validator->errors()->all()]);
			}


			$data = [];

			$data['event_name'] = $request->event_name;
			$data['description'] = $request->description;
			$data['college_id'] = $request->college_id;
			$data['start_date'] = $request->start_date;
			$data['end_date'] = $request->end_date;
			// $data['is_publish'] = $request->is_publish;
			$data['status'] = $request->status;

			Holiday::create($data);

			return response()->json(['success' => __('Data Added successfully.')]);
		}

		return response()->json(['success' => __('You are not authorized')]);
	}


	/**
	 * Display the specified resource.
	 *
	 * @param int $id
	 * @return Response
	 */
	public function show($id)
	{
		$holiday = Holiday::with('college')->findOrFail($id);

		return response()->json([
			'data' => $holiday,
			'name' => $holiday->college->name ?? 'N/A'
		]);
	}


	/**
	 * Show the form for editing the specified resource.
	 *
	 * @param int $id
	 * @return Response
	 */
	public function edit($id)
	{

		if (request()->ajax()) {
			$data = Holiday::findOrFail($id);

			return response()->json(['data' => $data]);
		}
	}

	/**
	 * Update the specified resource in storage.
	 *
	 * @param Request $request
	 * @param int $id
	 * @return Response
	 */
	public function update(Request $request)
	{
		$logged_user = auth()->user();

		if ($logged_user->can('edit-holiday')) {
			$id = $request->hidden_id;

			$validator = Validator::make(
				$request->only('event_name', 'description', 'start_date', 'end_date', 'college_id', 'status'),
				[
					'event_name' => 'required',
					'start_date' => 'required',
					'end_date' => 'required|after_or_equal:start_date',
					'college_id' => 'nullable',
					'status' => 'required',

				]
			);


			if ($validator->fails()) {
				return response()->json(['errors' => $validator->errors()->all()]);
			}


			$data = [];

			$data['event_name'] = $request->event_name;
			$data['description'] = $request->description;
			$data['college_id'] = $request->college_id;
			$data['start_date'] = $request->start_date;
			$data['end_date'] = $request->end_date;
			$data['status'] = $request->status;

			Holiday::find($id)->update($data);

			return response()->json(['success' => __('Data is successfully updated')]);
		} else {

			return response()->json(['success' => __('You are not authorized')]);
		}
	}

	/**
	 * Remove the specified resource from storage.
	 *
	 * @param int $id
	 * @return Response
	 */
	public function destroy($id)
	{
		// if (!env('USER_VERIFIED')) {
		// 	return response()->json(['error' => 'This feature is disabled for demo!']);
		// }
		$logged_user = auth()->user();

		if ($logged_user->can('delete-holiday')) {
			Holiday::whereId($id)->delete();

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

		if ($logged_user->can('delete-holiday')) {

			$holiday_id = $request['holidayIdArray'];
			$holiday = Holiday::whereIntegerInRaw('id', $holiday_id);
			if ($holiday->delete()) {
				return response()->json(['success' => __('Multi Delete', ['key' => trans('file.Holiday')])]);
			} else {
				return response()->json(['error' => 'Error,selected holidays can not be deleted']);
			}
		}
		return response()->json(['success' => __('You are not authorized')]);
	}

	public function calendarableDetails($id)
	{
		if (request()->ajax()) {
			$data = Holiday::with('college:id,name')->findOrFail($id);

			$new = [];

			$new['College'] = $data->college->name;
			$new['Event Name'] = $data->event_name;
			$new['Start Date'] = $data->start_date;
			$new['End Date'] = $data->end_date;
			$new['Description'] = $data->description;
			$new['Status'] = $data->status == 1 ? 'Active' : 'Inactive';

			return response()->json(['data' => $new]);
		}
	}


	// Add this new method to HolidayController

	public function copyToNextYear()
	{
		$user = auth()->user();

		if (!$user->can('store-holiday')) {
			return response()->json(['error' => __('You are not authorized')]);
		}

		$todayYear = date('Y');
		$nextYear = $todayYear + 1;

		// if (now()->year < $nextYear) {
		// 	return response()->json(['error' => __('Cannot copy before :year begins.', ['year' => $nextYear])]);
		// }

		$exists = Holiday::whereYear('start_date', $nextYear)->count();
		if ($exists > 0) {
			return response()->json(['error' => __('Holidays for :year already exist!', ['year' => $nextYear])]);
		}

		$holidays = Holiday::whereYear('start_date', $todayYear)->get();

		if ($holidays->isEmpty()) {
			return response()->json(['error' => __('No holidays found for current year to copy!')]);
		}

		$progressFile = storage_path("app/holiday-copy-progress.json");
		file_put_contents($progressFile, json_encode(['progress' => 0]));

		foreach ($holidays as $index => $holiday) {
			$copy = $holiday->replicate();

			// Safe date conversion
			$copy->start_date = Carbon::parse($holiday->getAttributes()['start_date'])->addYear();
			$copy->end_date = Carbon::parse($holiday->getAttributes()['end_date'])->addYear();

			$copy->created_at = now();
			$copy->updated_at = now();
			$copy->save();

			$progress = intval((($index + 1) / $holidays->count()) * 100);
			file_put_contents($progressFile, json_encode(['progress' => $progress]));

			usleep(100000); // 0.1 second
		}

		return response()->json(['success' => __('Holidays copied to :year successfully!', ['year' => $nextYear])]);
	}

	public function getHolidayCopyProgress()
	{
		$progressFile = storage_path("app/holiday-copy-progress.json");

		if (file_exists($progressFile)) {
			return response()->json(json_decode(file_get_contents($progressFile), true));
		}

		return response()->json(['progress' => 0]);
	}
}
